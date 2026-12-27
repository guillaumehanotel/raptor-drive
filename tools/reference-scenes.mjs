// The reference scenes of the graphic overhaul, from any build: the real game runs, then one picture per scene.
//
//   node tools/reference-scenes.mjs [out] [--build dist] [--only name,name] [--size 1920x1080] [--integrated] [--list] [--gen 4]
//   node tools/reference-scenes.mjs [out] --scout "177:14107,-3593 42:-1262,2279" [--away 600] [--hour 16.6] [--up 1.7]
//   node tools/reference-scenes.mjs [out] --url http://127.0.0.1:5173/ [--query "look=dusk"] [--looks legacy,dusk]
//
// --url photographs a server that is already running (the development one) instead of a build; --query adds to the
// address. --looks takes each scene under several looks of src/look.ts, without leaving the place: one row per scene,
// one column per look, to compare them. It opens the environment lab, where a look changes while the game runs.
// --scout looks at each place from eight sides, `away` m from it: one sheet per place, to choose where a scene stands. In
// the sheet the headings go 0, 45, 90, 135 on the first row and 180, 225, 270, 315 on the second; the vehicle of a scene
// that looks along heading h stands at x - sin(h) * (away + 14), z - cos(h) * (away + 14).
// The scenes are in tools/reference-scenes.json: a place, an hour, a view (chase, cabin, ground, air, foot), sometimes a
// weather event, a speed or an inner resolution. Each picture is what the player sees, without the interface.
// out/sheet.jpg puts them side by side, out/scenes.json says how each one was made and what the game was drawing.
// --gen takes every scene in that generation of the world instead of its own: the same places, as an older or newer relief makes them.
// --roads 30 forgets the chosen scenes: it takes that many places drawn at random on the paved roads around the six
// deserts of world 177, always the same ones, and shows each from the driving camera. What the world is like on
// average, and not at its best. [--reach 2600] m around each desert, [--hour 16.6].
// --drive "x,z,heading …" does the same for places given by hand (heading in degrees, 0 = toward +z).
// --pages 3 plays the game in several windows at once, each taking its share of the scenes (3 from nine scenes on).
// Events do not start by themselves here (?event=none): only what a scene asks for happens.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2), flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const has = (name) => { const i = args.indexOf('--' + name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const build = flag('build', 'dist'), only = flag('only', ''), [width, height] = flag('size', '1920x1080').split('x').map(Number), integrated = has('integrated'), list = has('list');
const scouted = flag('scout', ''), away = Number(flag('away', 600)), scoutHour = Number(flag('hour', 16.6)), eye = Number(flag('up', 1.7));
const forced = Number(flag('gen', 0)), roads = Number(flag('roads', 0)), reach = Number(flag('reach', 2600)), driven = flag('drive', ''), windows = Number(flag('pages', 0));
const url = flag('url', ''), looks = flag('looks', '').split(',').filter(Boolean), query = [flag('query', ''), looks.length ? 'environment-lab' : ''].filter(Boolean).join('&');
const out = args[0] ?? 'bench-results/reference';
const library = JSON.parse(await readFile(new URL('./reference-scenes.json', import.meta.url), 'utf8'));
// A place may say where it stands from the fifth generation on (`gen5`): that relief chose another start for some worlds,
// and the great shapes, which are laid out from the start, are not where they were.
let scenes = library.scenes.filter((scene) => roads || driven || !only || only.split(',').includes(scene.name)).map((scene) => ({ gen: 4, view: 'chase', gas: 0, wait: 5, scale: 1, ...library.places[scene.place], ...scene, ...(forced ? { gen: forced } : {}) }))
  .map(({ gen5, ...scene }) => (scene.gen > 4 ? { ...scene, ...gen5 } : scene));
if (list) { for (const s of scenes) console.log(`${s.name.padEnd(26)} ${s.desert.padEnd(17)} ${String(s.hour).padEnd(5)} ${s.view.padEnd(7)} ${s.event ?? ''}`); process.exit(0); }
if (!scenes.length) throw new Error('No scene of that name: see tools/reference-scenes.json');
const HIDDEN = 'body > :not(#scene), body > :not(#scene) * { visibility: hidden !important }';

/** Runs in the page: another world if needed, the vehicle put there, the ground loaded, the hour, the weather. */
async function arrange(scene) {
  const g = window.__game, { terrain, vehicle } = g, { seed, gen, x, z, heading } = scene;
  if (g.hero?.out) g.hero.embark();
  if (g.follow.inside) g.follow.toggle();
  g.follow.resume();
  g.follow.recenter();
  g.events.clear();
  if (!terrain.generator.is(seed, gen)) { terrain.change(seed, gen); g.props.reset(); g.leftovers?.clear(); }
  const move = () => {
    const a = heading * Math.PI / 180;
    vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true);
    vehicle.chassis.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, true);
    vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
    vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
  };
  move();
  const ready = terrain.ready(1200), hold = setInterval(move, 50);
  await ready;
  clearInterval(hold);
  move();
  vehicle.reset();
  g.daylight.hour = scene.hour;
  g.resolution.set(String(scene.scale));
  // The keyboard still answers (Pete gets out by the door); the pedals are held from here.
  const poll = (g.controls.__poll ??= g.controls.poll.bind(g.controls));
  g.controls.poll = scene.view === 'foot' ? poll : () => { poll(); g.input.throttle = scene.gas; g.input.handbrake = !scene.gas; };
  if (scene.view === 'cabin') g.follow.toggle();
  if (scene.event) g.events.force(scene.event);
}

/** Runs in the page: places on the paved roads around given spots, drawn with dice that never change. */
function roadPlaces({ anchors, per, reach, dice }) {
  const g = window.__game, { terrain } = g, TILE = 128, NAMES = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'];
  const world = terrain.generator, found = [];
  let state = 20261226 + dice * 7919;
  const rnd = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const anchor of anchors) {
    world.atlas.prepare(anchor.x, anchor.z, 30000);
    for (let n = 0, tries = 0; n < per && tries < per * 30; tries++) {
      const x = anchor.x + (rnd() * 2 - 1) * reach, z = anchor.z + (rnd() * 2 - 1) * reach, flip = rnd() < 0.5;
      let best = null;
      for (let ring = 0; ring <= 12 && !best; ring++) for (let j = -ring; j <= ring; j++) for (let i = -ring; i <= ring; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        for (const s of world.atlas.tile(Math.floor(x / TILE) + i, Math.floor(z / TILE) + j).segments) {
          if (s.dirt || s.width < 4) continue;
          const d = Math.hypot(s.x + s.dx / 2 - x, s.z + s.dz / 2 - z);
          if (!best || d < best.d) best = { d, x: s.x + s.dx / 2, z: s.z + s.dz / 2, heading: Math.atan2(s.dx, s.dz) * 180 / Math.PI + (flip ? 180 : 0) };
        }
      }
      if (!best || found.some((o) => Math.hypot(o.x - best.x, o.z - best.z) < 300)) continue;
      const weights = Array.from(world.biomesAt(best.x, best.z));
      found.push({ x: Math.round(best.x), z: Math.round(best.z), heading: Math.round(best.heading), desert: NAMES[weights.indexOf(Math.max(...weights))] });
      n++;
    }
  }
  return found;
}

/** Runs in the page: the view of a scene that is not the one of the game, drawn once the game has stopped. `up` in m. */
function look({ ahead, up, down }) {
  const g = window.__game, { camera, renderer, scene, terrain, vehicle } = g, p = vehicle.body.position, heading = vehicle.drawnHeading;
  g.renderer.setAnimationLoop(null);
  // In front of the vehicle, so that the landscape stands alone.
  const x = p.x + Math.sin(heading) * ahead, z = p.z + Math.cos(heading) * ahead;
  camera.fov = 60;
  camera.updateProjectionMatrix();
  camera.position.set(x, terrain.height(x, z) + up, z);
  camera.lookAt(x + Math.sin(heading) * 100, camera.position.y - down, z + Math.cos(heading) * 100);
  camera.updateMatrixWorld();
  g.props.aim(camera);
  terrain.aim(camera);
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
}

/** Runs in the page: another look on the same picture. `still`: the game is stopped on a view of its own. */
function dress({ name, still }) {
  const g = window.__game;
  g.look.use(name);
  g.daylight.update(0, g.vehicle.body.position);
  if (!still) return;
  g.renderer.setRenderTarget(null);
  g.renderer.render(g.scene, g.camera);
}

/** Runs in the page: a place seen from eight sides, the ground loaded around it. Gives the pictures. */
async function around({ seed, gen, x, z, away, hour, up }) {
  const g = window.__game, { camera, renderer, scene, terrain, vehicle } = g;
  if (!terrain.generator.is(seed, gen)) { terrain.change(seed, gen); g.props.reset(); g.leftovers?.clear(); }
  const move = () => {
    vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true);
    vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
    vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
  };
  move();
  const ready = terrain.ready(1200), hold = setInterval(move, 50);
  await ready;
  g.daylight.hour = hour;
  await new Promise((done) => setTimeout(done, 2500));
  clearInterval(hold);
  renderer.setAnimationLoop(null);
  const pictures = [];
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, cx = x - Math.sin(a) * away, cz = z - Math.cos(a) * away;
    camera.fov = 60;
    camera.updateProjectionMatrix();
    camera.position.set(cx, terrain.height(cx, cz) + up, cz);
    camera.lookAt(x, camera.position.y + away * 0.04, z);
    camera.updateMatrixWorld();
    g.props.aim(camera);
    terrain.aim(camera);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    pictures.push(renderer.domElement.toDataURL('image/jpeg', 0.88));
  }
  renderer.setAnimationLoop(g.frame);
  return pictures;
}

/** Runs in the page: what the game was drawing, to tell a picture of a broken scene from a real one. */
function facts() {
  const g = window.__game, { x, z } = g.vehicle.body.position, info = g.renderer.info.render, weights = Array.from(g.terrain.generator.biomesAt(x, z));
  return {
    at: [Math.round(x), Math.round(z)], speed: Math.round(g.vehicle.speed * 3.6), hour: +g.daylight.hour.toFixed(2), calls: info.calls, triangles: info.triangles,
    scale: g.resolution.scale, fog: Math.round(g.scene.fog.far), deserts: weights.map((w) => +w.toFixed(2)), events: g.events.debug().shown, state: g.hero?.state ?? 'driving',
  };
}

await mkdir(out, { recursive: true });
const server = url ? null : await preview({ logLevel: 'error', build: { outDir: build }, preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard({ integrated });
try {
  const errors = new Set(), first = scenes[0], address = url || server.resolvedUrls.local[0];
  const open = async () => {
    // (A context of its own: a window that is not in front would not be drawn.)
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => errors.add('ERR ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|GPU stall|AudioContext|radio|Radio|deprecated|net::|preload/i.test(m.text())) errors.add('console ' + m.text().slice(0, 300)); });
    await page.addInitScript(() => { localStorage.setItem('raptor-drive:zombies', 'off'); localStorage.setItem('raptor-drive:view-distance', '1200'); });
    await page.goto(`${address}?seed=${first.seed}&gen=${first.gen}&hour=${first.hour}&event=none${query ? '&' + query : ''}`);
    await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'));
    await page.evaluate(() => { const g = window.__game; g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10); });
    return page;
  };
  const page = await open();
  if (roads) {
    // One anchor per desert: the first place of the library that is wholly in it.
    const anchors = [], gen = forced || 5;
    for (const place of Object.values(library.places)) {
      const at = gen > 4 ? { ...place, ...place.gen5 } : place;
      if (place.seed === 177 && !place.desert.includes('/') && !anchors.some((a) => a.desert === place.desert)) anchors.push({ desert: place.desert, x: at.x, z: at.z });
    }
    // The roads are only known around the vehicle: it goes to each desert in turn.
    const places = [];
    for (const [k, anchor] of anchors.entries()) {
      await page.evaluate(arrange, { seed: 177, gen, view: 'chase', gas: 0, scale: 1, hour: scoutHour, heading: 0, ...anchor });
      places.push(...await page.evaluate(roadPlaces, { anchors: [anchor], per: Math.ceil(roads / anchors.length), reach, dice: k }));
    }
    scenes = places.slice(0, roads).map((place, k) => ({ name: `road-${String(k + 1).padStart(2, '0')}-${place.desert.toLowerCase()}`, seed: 177, gen, view: 'chase', gas: 0, wait: 5, scale: 1, hour: scoutHour, ...place }))
      .filter((scene) => !only || only.split(',').some((name) => scene.name.includes(name)));
  }
  // --drive "x,z,heading 42:x,z,heading": chosen places, seen from the driving camera (world 177 unless a seed is given).
  if (driven) scenes = driven.trim().split(/\s+/).map((spot, k) => {
    const [x, z, heading] = spot.split(':').at(-1).split(',').map(Number);
    return { name: `drive-${String(k + 1).padStart(2, '0')}`, seed: spot.includes(':') ? Number(spot.split(':')[0]) : 177, gen: forced || 5, view: 'chase', gas: 0, wait: 5, scale: 1, hour: scoutHour, x, z, heading: heading || 0 };
  });
  if (scouted) {
    for (const spot of scouted.trim().split(/\s+/)) {
      const [seed, at] = spot.split(':'), [x, z] = at.split(',').map(Number), cell = { width: 640, height: Math.round(640 * height / width) };
      const pictures = await page.evaluate(around, { seed: Number(seed), gen: forced || 4, x, z, away, hour: scoutHour, up: eye }), tiles = [];
      for (const [k, url] of pictures.entries()) tiles.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(cell.width, cell.height).toBuffer(), left: (k % 4) * cell.width, top: Math.floor(k / 4) * cell.height });
      const file = `${out}/scout-${seed}_${x}_${z}-${away}-${scoutHour}.jpg`;
      await sharp({ create: { width: cell.width * 4, height: cell.height * 2, channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 86 }).toFile(file);
      console.log(file);
    }
    for (const e of errors) console.log(e);
    process.exitCode = 0;
  }
  const made = [], tiles = [], columns = looks.length || Math.min(4, scenes.length), cell = { width: 640, height: Math.round(640 * height / width) };
  const take = async (page, n, scene) => {
    await page.evaluate(arrange, scene);
    await page.waitForTimeout(scene.wait * 1000);
    // A weather that comes from afar: the picture waits for it.
    if (scene.until) await page.waitForFunction((key) => window.__game.events.weather[key] > 0.45, scene.until, { timeout: 180000 }).catch(() => console.log(`${scene.name}: ${scene.until} never came`));
    if (scene.view === 'foot') {
      // Out by the door, as a player does, then a few steps away from the vehicle.
      await page.waitForFunction(() => Math.abs(window.__game.vehicle.speed) < 0.3 && !window.__game.vehicle.airborne);
      await page.keyboard.press('KeyX');
      await page.waitForFunction(() => window.__game.hero?.state === 'walking');
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(2200);
      await page.keyboard.up('KeyW');
      await page.waitForTimeout(600);
    }
    // The hour moves while the game waits: the picture is taken at the hour asked for.
    await page.evaluate((hour) => { window.__game.daylight.hour = hour; }, scene.hour);
    await page.waitForTimeout(400);
    const found = await page.evaluate(facts);
    if (scene.view === 'ground') await page.evaluate(look, { ahead: 14, up: 1.7, down: 0 });
    if (scene.view === 'air') await page.evaluate(look, { ahead: -60, up: 70, down: 26 });
    const still = scene.view === 'ground' || scene.view === 'air', file = `${scene.name}.png`;
    for (const [k, name] of (looks.length ? looks : ['']).entries()) {
      if (name) {
        await page.evaluate(dress, { name, still });
        await page.waitForTimeout(still ? 60 : 500);
      }
      const picture = await page.screenshot({ type: 'png', style: HIDDEN });
      await writeFile(`${out}/${name ? `${scene.name}--${name}.png` : file}`, picture);
      const at = name ? n * columns + k : n;
      tiles.push({ input: await sharp(picture).resize(cell.width, cell.height).toBuffer(), left: (at % columns) * cell.width, top: Math.floor(at / columns) * cell.height });
    }
    if (still) await page.evaluate(() => { const g = window.__game; g.renderer.setAnimationLoop(g.frame); });
    made[n] = ({ ...scene, file, link: `?seed=${scene.seed}&gen=${scene.gen}&hour=${scene.hour}${scene.event ? `&event=${scene.event}` : ''}`, found });
    console.log(`${scene.name}: ${found.calls} appels, ${Math.round(found.triangles / 1000)}k triangles, brume à ${found.fog} m, ${found.speed} km/h${found.events.length ? ', ' + found.events.join(' ; ') : ''}`);
  };
  if (!scouted) {
    const queue = [...scenes.entries()], count = Math.min(windows || (scenes.length > 8 ? 3 : 1), scenes.length);
    await Promise.all(Array.from({ length: count }, async (_, k) => {
      const own = k ? await open() : page;
      for (let next = queue.shift(); next; next = queue.shift()) await take(own, ...next);
    }));
  }
  if (!scouted) {
    await sharp({ create: { width: cell.width * columns, height: cell.height * Math.ceil(tiles.length / columns), channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 88 }).toFile(`${out}/sheet.jpg`);
    await writeFile(`${out}/scenes.json`, JSON.stringify({ build: url || build, query, looks, size: [width, height], card: integrated ? 'integrated' : 'discrete', scenes: made }, null, 1));
    for (const e of errors) console.log(e);
    console.log(`${out}/sheet.jpg`);
  }
} finally {
  await browser.close();
  await server?.close();
}
