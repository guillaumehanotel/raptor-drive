// The same shots of the labs, taken from one version then from another, for gallery-lab (docs/aventure/v17/galerie.md).
//   node tools/shoot-gallery.mjs v17 [ids or places…]                        the sources of this folder
//   node tools/shoot-gallery.mjs v16 --from=902a7f4 [ids or places…]         a commit, unpacked in /tmp: nothing is checked out here
//   node tools/shoot-gallery.mjs v16 --from=/another/checkout [ids…]         another folder, which is only read
//   BASE=http://127.0.0.1:5173/ node tools/shoot-gallery.mjs v17 [ids…]      a server already running
//   --draft=<folder>  large PNG there, nothing written in public/     --list  only rewrites public/gallery/gallery.json
//   --art             the copies of the illustrations of docs/villes-vegetales/
// W, H: size of the window (1600 × 900). KB: most a picture may weigh (210).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, symlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { launchOnCard } from './gpu.mjs';

const OUT = 'public/gallery', WIDTH = 1440, MOST = Number(process.env.KB ?? 210) * 1024;
const args = process.argv.slice(2), option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3), has = (name) => args.includes(`--${name}`);
const [version, ...wanted] = args.filter((a) => !a.startsWith('--')), draft = option('draft'), { places, shots } = JSON.parse(await readFile('tools/gallery-shots.json', 'utf8'));
for (const { id, place } of shots) if (!places[place]) throw new Error(`${id} : lieu inconnu, ${place}`);

/** As light as asked: by the quality first, then by the size, before the picture turns to blocks. */
async function write(picture, file, width = WIDTH, most = MOST) {
  let bytes, quality, wide;
  for (const share of [1, 0.88, 0.76]) for (wide = Math.round(width * share), quality = 84; quality >= 60; quality -= 4) {
    bytes = await sharp(picture).resize({ width: wide, withoutEnlargement: true }).webp({ quality, effort: 6, smartSubsample: true }).toBuffer();
    if (bytes.length <= most || (share < 0.8 && quality === 60)) { await writeFile(file, bytes); return `${file} ${wide} px, ${Math.round(bytes.length / 1024)} Ko, qualité ${quality}`; }
  }
}

/** What the page shows: the pictures that are really there, never a promise. */
async function list(taken = {}) {
  const file = `${OUT}/gallery.json`, old = JSON.parse(await readFile(file, 'utf8').catch(() => '{"versions":{}}')), folders = (await readdir(OUT, { withFileTypes: true })).filter((f) => f.isDirectory() && f.name !== 'art').map((f) => f.name).sort();
  const versions = Object.fromEntries(folders.map((name) => [name, { ...old.versions[name], ...taken[name] }]));
  const rows = shots.map(({ id, title, place, lab, camera, art, note, versions: own = {} }) => ({
    id, title, place, lab, eye: typeof camera === 'string' ? camera : 'free', ...(art && existsSync(`${OUT}/art/${art.replace(':', '-')}.webp`) && { art: art.replace(':', '-') }), ...(note && { note }),
    in: folders.filter((name) => existsSync(`${OUT}/${name}/${id}.webp`)), ...(Object.keys(own).length && { moved: Object.keys(own) }),
  })).filter((row) => row.in.length);
  await writeFile(file, `${JSON.stringify({ places, versions, shots: rows }, null, 1)}\n`);
  let total = 0;
  for (const name of [...folders, 'art']) for (const one of await readdir(`${OUT}/${name}`).catch(() => [])) total += (await stat(`${OUT}/${name}/${one}`)).size;
  console.log(`${file} : ${rows.length} plans, ${(total / 1048576).toFixed(2)} Mo en tout`);
}

if (has('art')) {
  await mkdir(`${OUT}/art`, { recursive: true });
  for (const name of new Set(shots.map(({ art }) => art).filter(Boolean))) {
    // « relais:top »: only that half of a sheet which tells two moments.
    const [sheet, half] = name.split(':'), image = sharp(`docs/villes-vegetales/${sheet}.png`), { width, height } = await image.metadata(), tall = Math.floor(height / 2);
    console.log(await write(half ? await image.extract({ left: 0, top: half === 'top' ? 0 : tall, width, height: tall }).toBuffer() : `docs/villes-vegetales/${sheet}.png`, `${OUT}/art/${name.replace(':', '-')}.webp`, 1200, 140 * 1024));
  }
}
if (has('art') || has('list')) { await list(); process.exit(); }
if (!version) { console.error('node tools/shoot-gallery.mjs <version> [plans ou lieux…] [--from=<commit ou dossier>] [--draft=<dossier>]'); process.exit(2); }

const chosen = shots.filter(({ id, place, only }) => (!wanted.length || wanted.includes(id) || wanted.includes(place)) && (!only || only.includes(version)));
if (!chosen.length) throw new Error('Aucun plan de ce nom');
const git = (dir, ...rest) => { try { return execFileSync('git', ['-C', dir, ...rest], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
/** The folder whose sources are drawn, and its commit. */
async function source() {
  const from = option('from') ?? '.';
  if (existsSync(from)) return { root: resolve(from), commit: git(from, 'rev-parse', '--short', 'HEAD') + (git(from, 'status', '--porcelain', '--', 'src', 'public/models', 'public/textures') ? ' + modifications' : '') };
  const commit = git('.', 'rev-parse', '--short', `${from}^{commit}`), root = `/tmp/raptor-shots-${commit}`;
  if (!commit) throw new Error(`Ni un dossier ni un commit : ${from}`);
  if (!existsSync(`${root}/node_modules`)) {
    await mkdir(root, { recursive: true });
    const parts = git('.', 'ls-tree', '--name-only', commit).split('\n').filter((name) => /^(src|public|.*\.html|package\.json|tsconfig\.json|vite\.config\.mjs|CHANGELOG\.md)$/.test(name));
    execFileSync('tar', ['-x', '-C', root], { input: execFileSync('git', ['archive', commit, ...parts], { maxBuffer: 2 ** 30 }) });
    await symlink(resolve('node_modules'), `${root}/node_modules`);
  }
  return { root, commit };
}
let server = null, base = process.env.BASE, commit = option('commit') ?? '';
if (!base) {
  const { createServer } = await import('vite'), from = await source();
  commit = from.commit;
  // `runner`: the configuration is read without a copy beside it. The cache is ours too: nothing is written in the other folder.
  server = await createServer({ root: from.root, configFile: `${from.root}/vite.config.mjs`, configLoader: 'runner', logLevel: 'error', cacheDir: `/tmp/raptor-gallery-vite-${process.pid}`, server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null, fs: { strict: false } } });
  await server.listen();
  base = `http://127.0.0.1:${server.httpServer.address().port}/`;
}

/** In the page. The same few public things in every version: no picture depends on what a version has of its own. */
const frame = async ({ camera, pete, vehicle, along, step, inside, hour }) => {
  const { stage, way } = window.__lab, { orbit, scene, fog, ground } = stage, settle = (ms) => new Promise((next) => setTimeout(next, ms));
  // A share of the road of the first delivery, from the garage to the relay.
  if (along !== undefined && !way) { const { x, z, y, heading } = window.__lab.land.roads.line('grande-route').beside(4420 + along * 5860, 2.4); stage.setMode('drive'); await window.__lab.go(x, z, heading, y); } // since V17, a road of the canton: its ground comes first
  else if (along !== undefined) { const k = Math.round(along * (way.road.length - 2)), [x, z] = way.road[k], [a, b] = way.road[k + 1], h = Math.atan2(a - x, b - z); vehicle = [x - 2.4 * Math.cos(h), z + 2.4 * Math.sin(h), h]; }
  if (vehicle) { stage.setMode('drive'); stage.place(...vehicle); stage.follow.recenter(); }
  if (pete) { const [x, z, heading, y] = pete; stage.setMode('walk'); stage.putPete(x, z, heading, y); stage.hero.recenter(); }
  // From where the view of the lab puts him: a street that has moved since then is still seen from the same step.
  if (step) { const { ahead = 0, aside = 0, turn = 0 } = step, { x, z, y } = stage.hero.position, h = stage.hero.heading, a = x + ahead * Math.sin(h) - aside * Math.cos(h), b = z + ahead * Math.cos(h) + aside * Math.sin(h); stage.putPete(a, b, h + (turn * Math.PI) / 180, y + 0.6); stage.hero.recenter(); }
  // The seat of the driver, by the function of the game: the labs of V16 did not call it.
  if (inside) { const { follow, vehicle: car } = stage, head = { offset: stage.camera.position.clone().set(0, 0, 0), nod: 0 }; follow.inside = true; stage.add({ update(dt) { follow.ride(car.shell, head, 0, car.speed, 0, dt); } }); }
  if (hour !== undefined) stage.daylight.hour = hour;
  if (typeof camera === 'object') {
    const { at, to, focal = 20.8, roll = 0, above = false } = camera, eye = stage.camera.position.clone().set(...at), aim = eye.clone().set(...to), high = Math.max(1, at[1] - ground.height(at[0], at[2]));
    stage.setMode('orbit');
    orbit.enabled = false;
    const place = () => {
      const one = stage.camera;
      one.position.copy(eye);
      one.up.set(0, 1, 0);
      one.lookAt(aim);
      one.rotateZ((-roll * Math.PI) / 180);
      one.fov = (2 * Math.atan(12 / focal) * 180) / Math.PI; // mm of a 24 × 36
      one.updateProjectionMatrix();
    };
    // Drawn, and in the shade, as if the player were just before the eye.
    orbit.update = () => { orbit.distance = high + 5; orbit.target.copy(aim).sub(eye).setLength(Math.min(5 + 1.5 * (high - 1), aim.distanceTo(eye))).add(eye); place(); };
    stage.add({ update: place });
    // The haze a player has at this place: that of the view from above starts farther.
    if (!above) scene.onBeforeRender = () => { fog.far = ground.viewDistance; fog.near = ground.haze ?? Math.min(140, 0.25 * fog.far); };
  } else if (camera === 'player' && stage.mode === 'orbit') throw new Error('« player » demandé, mais le laboratoire montre une vue libre');
  await settle(300);
  for (let k = 0; k < 400 && ground.follow(stage.camera.position, 60) > 0; k++) await settle(0);
};

const empty = async (picture) => (await sharp(picture).stats()).channels.every(({ stdev }) => stdev < 3);
const taken = [], browser = await launchOnCard();
let failed = 0;
try {
  const page = await browser.newPage({ viewport: { width: Number(process.env.W ?? 1600), height: Number(process.env.H ?? 900) } });
  await page.addInitScript(() => localStorage.clear()); // a relay already brought back to life would stay so
  page.on('pageerror', (e) => console.log('[exception]', e.message));
  for (const shot of chosen) {
    const { id, lab, wait = 1800, memory, ...rest } = { ...shot, ...shot.versions?.[version] }, start = Date.now();
    await page.addInitScript((kept) => { localStorage.clear(); for (const [key, value] of Object.entries(kept)) localStorage.setItem(key, JSON.stringify(value)); }, memory ?? {}); // a place as it is once its story has been played
    try {
      await page.goto(`${base}labs.html?${lab}&bare&shots`);
      await page.waitForFunction(() => { const cover = document.getElementById('lab-loading'); return window.__lab?.stage && cover?.hidden || cover?.classList.contains('failed'); }, null, { timeout: 120000 });
      if (await page.evaluate(() => document.getElementById('lab-loading').classList.contains('failed'))) throw new Error('le laboratoire n’a pas démarré');
      await page.evaluate(frame, rest);
      await page.waitForTimeout(wait);
      const shoot = () => page.screenshot({ style: 'body > :not(#scene) { visibility: hidden !important }' }), folder = draft ?? `${OUT}/${version}`;
      let picture = await shoot();
      // A canvas not drawn yet comes out black: once more, then it is a failure.
      if (await empty(picture)) { await page.waitForTimeout(3000); picture = await shoot(); if (await empty(picture)) throw new Error('image vide'); }
      await mkdir(folder, { recursive: true });
      if (draft) { await writeFile(`${folder}/${id}.png`, picture); console.log(`${folder}/${id}.png`, `${Date.now() - start} ms`); } else console.log(await write(picture, `${folder}/${id}.webp`), `${Date.now() - start} ms`);
      taken.push(id);
    } catch (error) { failed++; console.error(`${id} : ${error.message.split('\n')[0]}`); }
  }
} finally {
  await browser.close();
  await server?.close();
}
if (!draft && taken.length) await list({ [version]: { commit, date: new Date().toISOString().slice(0, 10) } });
process.exit(failed ? 1 : 0);
