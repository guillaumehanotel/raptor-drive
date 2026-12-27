// Start Vite first. The creatures drawn in Bestiarium, in the actual game with a manual clock: their files, how they stand on
// the ground, impacts at every speed, bullets, blows on foot, mixed hordes, the setting of the menu, the demonstration link.
// `--only=<part>` plays one part (life, slow, fast, foot, menu, mix); `--shots <folder>` also takes pictures.
import { chromium } from 'playwright';
import { stage } from './stage.mjs';

const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1];
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null, only = option('only');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
const failed = [];
const report = (title, cases) => {
  const bad = Object.entries(cases).filter(([, ok]) => ok !== true);
  console.log(bad.length ? 'ÉCHEC' : 'ok   ', title, bad.length ? JSON.stringify(Object.fromEntries(bad)) : '');
  if (bad.length) failed.push(title);
};
const NAMES = ['leek', 'corn', 'aubergine', 'onion', 'pepper', 'pumpkin', 'watermelon', 'artichoke'];

async function desert(extra = '', hostiles = 'bestiary', before = async () => {}) {
  const made = await stage(browser, { viewport: { width: 960, height: 540 }, render: `&render=no-aa${shots ? '' : ',no-shadows,no-sky,no-clouds,no-props,no-sites,no-stones,no-ranges'}${extra}`, hostiles, before }), { page } = made;
  await page.exposeFunction('shot', async (name) => { if (shots) await page.screenshot({ style: 'body > :not(#scene) { visibility:hidden !important }', path: `${shots}/${name}.png` }); });
  if (shots) await page.waitForTimeout(2500); // the game fades in
  await page.evaluate(([names, wanted]) => {
    const g = window.__game, z = g.zombies, V = g.camera.position.constructor;
    window.V = V;
    window.breedsOf = () => Object.fromEntries([...z.cast.plain, ...z.cast.bands.flat()].map((breed, i) => [names[i], breed]));
    window.at = (x, d) => new V(x, g.terrain.height(x, d), d);
    window.look = (from, to) => { g.camera.position.set(...from); g.camera.lookAt(...to); g.camera.updateMatrixWorld(); };
    window.snap = async (name) => { if (!wanted) return; z.group.visible = true; z.draw(g.camera, 0); g.renderer.render(g.scene, g.camera); await window.shot(name); };
    window.calm = () => { g.terrain.follow(0, 0); window.reset(); z.spawnIn = 1e9; };
    window.run = async (n) => {
      for (let i = 0; i < n; i += 3) {
        window.tick(Math.min(3, n - i));
        const p = g.vehicle.chassis.translation();
        g.terrain.follow(p.x, p.z, g.vehicle.chassis.linvel());
        if (i % 30 === 0) await new Promise((done) => { setTimeout(done); });
      }
    };
  }, [NAMES, !!shots]);
  return made;
}

/** Their files, their feet, how they are drawn from close to far. */
async function life() {
  const { page, errors } = await desert();
  const grown = await page.evaluate(() => {
    const z = window.__game.zombies;
    return Object.entries(window.breedsOf()).map(([name, { blueprint: b, family }]) => ({
      name, family, triangles: [b.near, b.mid, b.far].map((mesh) => mesh.index.count / 3), bones: b.design.bones.length, pieces: b.design.parts.length,
      pace: +b.pace.walk.toFixed(2), rush: b.pace.chase,
    })).concat([{ name: 'herds', count: z.herds.size }]);
  });
  const herds = grown.pop();
  console.log(grown.map(({ name, triangles, bones, pieces, pace, rush }) => `${name} ${triangles.join('/')} · ${bones} os · ${pieces} pièces · ${pace} puis ${rush} m/s`).join('\n'));
  report('les huit créatures arrivent, dans les budgets du jeu', {
    names: grown.map(({ name }) => name).join() === NAMES.join(), family: grown.every(({ family }) => family === 'bestiary'), herds: herds.count === 8,
    budget: grown.every(({ triangles: [near, mid, far] }) => near <= 4500 && mid <= 1800 && far <= 700),
  });
  const feet = await page.evaluate(async () => {
    const g = window.__game, z = g.zombies, out = {};
    window.calm();
    for (const [name, breed] of Object.entries(window.breedsOf())) {
      const { blueprint: b } = breed, { poser, design } = b, at = new window.V(), found = { slide: 0, under: 0, slope: 0 };
      for (const mode of ['walk', 'chase']) {
        const seconds = 1 / 60, pace = mode === 'walk' ? b.pace.walk : b.pace.chase, share = (pace * seconds) / design.stride[mode];
        const last = design.legs.map(() => null), low = design.legs.map(() => Infinity);
        for (let phase = 0; phase < 1; phase += share) { b.pose({ mode, phase, pace, drift: 0 }); design.legs.forEach((leg, k) => { low[k] = Math.min(low[k], poser.wp[leg.foot].y); }); }
        for (let phase = 0; phase < 1; phase += share) {
          b.pose({ mode, phase, pace, drift: 0 });
          design.legs.forEach((leg, k) => {
            at.copy(poser.wp[leg.foot]);
            found.under = Math.max(found.under, -at.y);
            const down = at.y < low[k] + 0.0005;
            // Between two moments both on the ground, a foot goes back as fast as the creature advances.
            if (down && last[k]?.down && last[k].before) found.slide = Math.max(found.slide, Math.abs(at.z - last[k].z + pace * seconds));
            last[k] = { z: at.z, down, before: last[k]?.down };
          });
        }
        // On a slope and over bumps: each foot stays as far above the ground as it was above the flat.
        const height = (x, z) => 0.18 * z + 0.1 * x;
        for (let phase = 0; phase < 1; phase += 0.05) {
          b.pose({ mode, phase, pace, drift: 0 });
          const flat = design.legs.map((leg) => poser.wp[leg.foot].clone());
          b.pose({ mode, phase, pace, drift: 0, ground: height });
          design.legs.forEach((leg, k) => { const want = flat[k].y + height(flat[k].x, flat[k].z); if (flat[k].y < low[k] + 0.01) found.slope = Math.max(found.slope, Math.abs(poser.wp[leg.foot].y - want)); });
        }
      }
      out[name] = Object.fromEntries(Object.entries(found).map(([k, v]) => [k, +v.toFixed(3)]));
    }
    return out;
  });
  console.log('Pieds (m)', JSON.stringify(feet));
  report('les pieds ne glissent pas, ne s’enfoncent pas et suivent la pente', { slide: Object.values(feet).every((f) => f.slide < 0.03), under: Object.values(feet).every((f) => f.under < 0.02), slope: Object.values(feet).every((f) => f.slope < 0.06) });

  const levels = await page.evaluate(async () => {
    const g = window.__game, z = g.zombies, out = {};
    window.calm();
    const list = Object.values(window.breedsOf());
    const row = (d, apart = 2.3) => list.map((breed, i) => { const w = z.spawn(window.at((i - 3.5) * apart, d), breed); w.pause = true; w.yaw = w.root.rotation.y = Math.PI; w.root.scale.setScalar(1); return w; });
    const near = row(12);
    window.look([0, g.terrain.height(0, 0) + 2, 1], [0, g.terrain.height(0, 12) + 0.8, 12]);
    z.draw(g.camera, 1 / 60);
    out.near = near.every((w) => w.body.near.visible && !w.body.mid.visible);
    await window.snap('front');
    window.calm();
    const mid = row(22);
    window.look([0, g.terrain.height(0, 0) + 2, 0], [0, g.terrain.height(0, 22) + 1, 22]);
    z.draw(g.camera, 1 / 60);
    out.mid = mid.every((w) => w.body.mid.visible && !w.body.near.visible);
    await window.snap('middle');
    window.calm();
    const far = row(42, 3);
    window.look([0, g.terrain.height(0, 0) + 2, 0], [0, g.terrain.height(0, 42) + 1, 42]);
    z.draw(g.camera, 1 / 60);
    out.far = far.every((w) => !w.root.parent) && list.every((breed) => z.herds.get(breed).batch.count === 1);
    window.calm();
    const m = new (g.camera.matrix.constructor)();
    for (let k = 0; k < 120; k++) {
      const p = window.at(-30 + (k % 20) * 3 + (k % 3), 26 + Math.floor(k / 20) * 4), uruk = (k % 3) - 1;
      m.makeRotationY(Math.PI).setPosition(p.x, p.y, p.z);
      z.figure(uruk, m, k % 2 ? 'walk' : 'chase', k * 0.37, k, uruk < 0 ? 0.7 : 3);
    }
    out.figures = [...z.herds.values()].reduce((sum, h) => sum + h.count, 0) === 120;
    window.look([0, g.terrain.height(0, 0) + 5, 4], [0, g.terrain.height(0, 34), 34]);
    await window.snap('horde');
    window.calm();
    const [least] = list;
    out.population = await (async () => { z.spawnIn = 0; window.tick(600); const seen = new Set(z.walkers.map((w) => w.breed)); return z.walkers.length >= 3 && z.walkers.length <= 60 && seen.size >= 2 && !!least; })();
    return out;
  });
  report('de près, à mi-distance, de loin, en horde, et le désert se peuple', levels);
  if (shots) for (const hour of [7, 21]) {
    await page.evaluate(async (hour) => {
      const g = window.__game, z = g.zombies;
      window.calm();
      g.daylight.hour = hour;
      g.daylight.update(0, g.vehicle.body.position);
      Object.values(window.breedsOf()).forEach((breed, i) => { const w = z.spawn(window.at((i - 3.5) * 2, 11), breed); w.pause = true; w.yaw = w.root.rotation.y = Math.PI - 0.5; });
      window.look([0, g.terrain.height(0, 0) + 1.7, 1], [0, g.terrain.height(0, 11) + 0.8, 11]);
      for (let i = 0; i < 3; i++) z.draw(g.camera, 1 / 60);
      await window.snap(`hour-${hour}`);
    }, hour);
  }
  report('aucune erreur dans la console (vie)', { errors: errors.length === 0 || errors.join(' | ') });
  await page.close();
}

async function impacts(speeds) {
  const { page, errors } = await desert();
  for (const kmh of speeds) {
    const result = await page.evaluate(async (kmh) => {
      const g = window.__game, z = g.zombies, out = {};
      for (const [name, breed] of Object.entries(window.breedsOf())) {
        window.calm();
        const car = g.vehicle, depth = car.collider.halfExtents().z, { design } = breed.blueprint, w = z.spawn(window.at(0, depth + 0.6 + design.long), breed);
        w.root.rotation.y = w.yaw = Math.PI;
        w.pause = true;
        const joints = g.world.impulseJoints.len();
        car.chassis.setLinvel({ x: 0, y: 0, z: kmh / 3.6 }, true);
        window.tick(Math.max(2, Math.ceil(1.2 / (kmh / 3.6 / 60))));
        const doll = z.fallen[0]?.doll, there = () => z.fallen.some((entry) => entry.doll === doll);
        const start = doll && { ...doll.position() }, hit = z.fallen.length === 1, whole = doll?.size === design.parts.length, stain = g.dirt.count.value > 0, shed = doll?.shed ?? 0;
        let finite = true, end = start, most = 0;
        // Two seconds, and for those that bounce on, the time to come to rest.
        const high = () => end.y - g.terrain.height(end.x, end.z) > 1.5;
        for (let k = 0; k < 30 && doll && there() && (k < 7 || !doll.landed || high()); k++) {
          await window.run(20);
          if (!there()) break;
          end = { ...doll.position() };
          most = Math.max(most, end.y - start.y);
          finite &&= doll.segments.every((s) => Number.isFinite(s.body.translation().x + s.body.rotation().w));
          if (k === 0 && kmh === 80) { window.look([end.x - 6, start.y + 1.6, end.z - 2], [end.x, Math.max(end.y, start.y) + 0.2, end.z]); await window.snap(`impact-${name}`); }
        }
        const kept = !!doll && there();
        let together = true;
        if (kept) {
          window.look([end.x - 6, end.y + 2.4, end.z], [end.x, end.y, end.z]);
          z.draw(g.camera, 1 / 60);
          const core = new window.V().copy(doll.position()), flown = new Set(doll.loose.map((one) => one.bone));
          together = w.body.skeleton.bones.slice(1).every((bone) => flown.has(bone) || bone.getWorldPosition(new window.V()).distanceTo(core) < design.tall + 2);
          if (kmh === 80) await window.snap(`rest-${name}`);
        }
        const rest = end ? end.y - g.terrain.height(end.x, end.z) : null;
        out[name] = { hit, whole, stain, finite, together, kept, landed: kept && doll.landed, shed, wears: design.loose.length, travel: end ? +(end.z - start.z).toFixed(1) : 0, most: +most.toFixed(1), rest: rest === null ? null : +rest.toFixed(2) };
        z.clear();
        out[name].removed = g.world.impulseJoints.len() === joints;
      }
      return out;
    }, kmh);
    console.log(`${kmh} km/h`, Object.entries(result).map(([name, r]) => `${name} ${r.travel} m, haut ${r.most}, ${r.shed}/${r.wears} perdus, repose à ${r.rest}`).join(' · '));
    for (const [name, r] of Object.entries(result)) {
      const { wears, shed, travel, most, rest, kept, landed, ...sure } = r;
      // The heavy ones stand up to a vehicle that comes slowly.
      if (kmh <= 20 && !r.hit) { report(`${name} tient bon à ${kmh} km/h`, { heavy: NAMES.indexOf(name) > 4, nothing: r.shed === 0 && r.removed }); continue; }
      report(`${name} percuté à ${kmh} km/h`, { ...sure, kept: kept || kmh >= 200, landed: landed || kmh >= 200, travel: travel > (kmh >= 80 ? 2 : 0.2), shed: kmh < 80 || shed > 0, onGround: rest === null || !kept || (rest > -0.3 && rest < 2.2), low: most < 14, wears: wears > 0 });
    }
  }
  report('aucune erreur dans la console (chocs)', { errors: errors.length === 0 || errors.join(' | ') });
  await page.close();
}

/** At walking pace, under fire, and against someone on foot. */
async function foot() {
  const { page, errors } = await desert();
  const result = await page.evaluate(async () => {
    const g = window.__game, z = g.zombies, car = g.vehicle, out = {};
    for (const [name, breed] of Object.entries(window.breedsOf())) {
      const r = out[name] = {};
      window.calm();
      let w = z.spawn(window.at(0, car.collider.halfExtents().z + breed.long * 0.6), breed);
      w.root.rotation.y = w.yaw = Math.PI; w.pause = true;
      car.chassis.setLinvel({ x: 0, y: 0, z: 1.1 }, true);
      window.tick(8);
      r.pushedAside = z.fallen.length === 0 && w.cooldown > 0;

      window.calm();
      w = z.spawn(window.at(6, 12), breed);
      const from = window.at(0, 12).add({ x: 0, y: 0.9, z: 0 });
      w.root.rotation.y = w.yaw = 0; w.pause = true;
      window.tick(1);
      const foe = { id: 0, at: new window.V(), tall: 0, wide: 0, menace: 0, hits: 0, uruk: false }, aim = new window.V(w.at.x, w.at.y + breed.torso, w.at.z).sub(from).normalize();
      const t = z.trace(from, aim, 60, foe), point = from.clone().addScaledVector(aim, t), results = [];
      for (let n = 0; n < breed.hits; n++) { results.push(z.shoot(foe.id, point, aim, 0, 1)); window.tick(2); }
      r.shot = foe.id > 0 && results.join() === [...Array(breed.hits - 1).fill('hurt'), 'down'].join();
      window.tick(110);
      r.falls = z.fallen.length === 1 && !!z.fallen[0].doll.landed;

      window.calm();
      w = z.spawn(window.at(30, 14), breed);
      let shoves = 0, finite = true, closest = Infinity;
      const prey = { position: window.at(30, 4).clone(), velocity: new window.V(), heading: 0, view: 0, hidden: false, state: 'walk', shove: () => { shoves++; } };
      window.look([21, prey.position.y + 3, 8], [30, prey.position.y + 0.5, 8]);
      let shotTaken = false;
      for (let k = 0; k < 1100 && !shoves; k++) {
        z.before(car); g.world.step(); z.step(car, g.dirt, 1 / 60, prey);
        if (k % 4 === 0) z.draw(g.camera, 4 / 60);
        closest = Math.min(closest, w.at.distanceTo(prey.position));
        finite &&= w.body.skeleton.bones.every((bone) => Number.isFinite(bone.quaternion.x + bone.position.x));
        if (!shotTaken && w.chase && !w.act && closest < 6) { shotTaken = true; window.look([w.at.x - 4, w.at.y + 1.3, w.at.z - 1], [w.at.x, w.at.y + 0.8, w.at.z]); await window.snap(`chase-${name}`); window.look([21, prey.position.y + 3, 8], [30, prey.position.y + 0.5, 8]); }
      }
      r.strikes = shoves > 0 && closest < breed.strike + 0.3;
      r.finite = finite;
    }
    return out;
  });
  for (const [name, r] of Object.entries(result)) report(`${name} : écarté au pas, abattu au revolver, poursuit et frappe Pete`, r);
  report('aucune erreur dans la console (à pied)', { errors: errors.length === 0 || errors.join(' | ') });
  await page.close();
}

async function menu() {
  const { page, errors } = await desert('&bestiary', 'both');
  const demo = await page.evaluate(async () => {
    const g = window.__game, z = g.zombies;
    window.tick(2);
    const { x, y, z: d } = g.vehicle.body.position, near = z.walkers.filter((w) => w.at.distanceTo(g.vehicle.body.position) < 40);
    window.look([x, y + 3.2, d + 3], [x, y + 0.6, d + 22]);
    await window.snap('demo');
    return { eight: near.length === 8 && new Set(near.map((w) => w.breed)).size === 8, untouched: localStorage.getItem('raptor-drive:zombies') === null, checked: document.querySelector('input[name="zombies"]:checked').value === 'on' };
  });
  report('le lien ?bestiary fait venir les huit créatures sans toucher aux préférences', demo);
  const setting = await page.evaluate(async () => {
    const z = window.__game.zombies, out = {}, KEY = 'raptor-drive:zombies';
    const choose = async (value) => { document.querySelector(`input[name="zombies"][value="${value}"]`).click(); await z.ready; window.tick(300); };
    const all = (test) => z.enabled && z.walkers.length >= 3 && z.walkers.every(test);
    await choose('classic');
    out.classic = z.kind === 'classic' && all((w) => !w.breed.blueprint);
    await choose('off');
    out.off = !z.enabled && !z.walkers.length;
    await choose('on');
    out.again = z.kind === 'both' && all((w) => !!w.breed.blueprint) && localStorage.getItem(KEY) === 'on';
    return out;
  });
  report('le réglage passe d’une population à l’autre', setting);
  report('aucune erreur dans la console (menu)', { errors: errors.length === 0 || errors.join(' | ') });
  await page.close();
}

/** The Chiendent and those of the bestiary together, as everybody plays. */
async function mix() {
  const { page, errors } = await desert('', 'both');
  const found = await page.evaluate(async () => {
    const g = window.__game, z = g.zombies, out = {}, drawn = (breed) => breed.family === 'bestiary', cast = z.from();
    const lists = [cast.plain, ...cast.bands];
    out.eight = lists.flat().filter(drawn).length === 8;
    out.all = lists.flat().length === new Set(lists.flat()).size && z.casts.chiendent.plain.every((breed) => cast.plain.includes(breed));
    // The hordes call the first two bands: both must hold some of each.
    out.lists = [0, 1, 2].every((k) => lists[k].some(drawn) && lists[k].some((breed) => !drawn(breed)));
    const groups = { mixed: 0, all: 0 }, seen = new Set();
    let spread = Infinity;
    for (let n = 0; n < 60; n++) {
      window.calm();
      if (n % 2) for (let k = 0; k < 12; k++) z.spawn(window.at(-60 + k * 3, 90), cast.plain[0]); // then it is the turn of a band
      const before = z.walkers.length;
      z.populate(g.vehicle.chassis.translation(), 0);
      const group = z.walkers.slice(before);
      if (!group.length) continue;
      groups.all++;
      if (group.some((w) => drawn(w.breed)) && group.some((w) => !drawn(w.breed))) groups.mixed++;
      for (const a of group) { seen.add(a.breed); for (const b of group) if (a !== b) spread = Math.min(spread, a.at.distanceTo(b.at)); }
    }
    out.groups = groups.all > 40 && groups.mixed / groups.all > 0.6 || JSON.stringify(groups);
    out.seen = [...seen].filter(drawn).length === 8 || [...seen].filter(drawn).length;
    out.apart = spread > 1.4 || spread;
    window.calm();
    z.spawnIn = 0;
    window.tick(1500);
    out.crowd = z.walkers.some((w) => drawn(w.breed)) && z.walkers.some((w) => !drawn(w.breed)) && z.walkers.length <= 60;
    // The next desert has its own Chiendent, and the same guests.
    const next = (z.here + 1) % 6;
    for (let k = 0; k < 200 && !z.from(next); k++) await new Promise((done) => { setTimeout(done, 50); });
    const other = z.from(next);
    out.next = !!other && other !== cast && [other.plain, ...other.bands].flat().filter(drawn).length === 8;
    // Another world lets go of its Chiendent, not of the guests.
    const guests = lists.flat().filter(drawn);
    z.uproot({ x: 0, z: 0 });
    await z.ready;
    out.world = z.kind === 'both' && z.loaded && guests.every((breed) => z.herds.has(breed)) && [z.from().plain, ...z.from().bands].flat().filter(drawn).length === 8;
    window.reset(); z.spawnIn = 1e9;
    z.populate(g.vehicle.chassis.translation(), 0);
    window.look([-7, g.terrain.height(-7, 58) + 3, 58], [0, g.terrain.height(0, 72), 72]);
    window.tick(30);
    await window.snap('mixed');
    return out;
  });
  report('le Chiendent et les Flétris dans les mêmes groupes, les mêmes hordes et tous les déserts', found);
  report('aucune erreur dans la console (mélange)', { errors: errors.length === 0 || errors.join(' | ') });
  await page.close();
  const alone = await desert('', 'both', (page) => page.route('**/models/bestiary/*', (route) => route.abort()));
  report('sans leurs fichiers, le Chiendent marche seul', await alone.page.evaluate(() => { const z = window.__game.zombies; return { alone: z.enabled && [z.from().plain, ...z.from().bands].flat().every((breed) => breed.family !== 'bestiary') }; }));
  await alone.page.close();
}

const parts = { life, slow: () => impacts([20, 80]), fast: () => impacts([130, 200]), foot, menu, mix };
try {
  for (const [name, play] of Object.entries(parts)) if (!only || only === name) await play();
} finally { await browser.close(); }
console.log(failed.length ? `${failed.length} échec(s) : ${failed.join(' ; ')}` : 'Tout est bon');
process.exit(failed.length ? 1 : 0);
