// Start Vite first. The Chiendent in the actual game, with a manual clock: growth, population, hordes, impacts at every speed,
// bullets, blows on foot, saps, the setting of the menu, the demonstration link, the creatures of each desert and of another
// world. `--shots <folder>` also takes pictures; `--regions` only plays the end, from the demonstration link on.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { stage } from './stage.mjs';

const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
const failed = [];
const report = (title, cases) => {
  const bad = Object.entries(cases).filter(([, ok]) => ok !== true);
  console.log(bad.length ? 'ÉCHEC' : 'ok   ', title, bad.length ? JSON.stringify(Object.fromEntries(bad)) : '');
  if (bad.length) failed.push(title);
};

try {
  first: {
  if (process.argv.includes('--regions')) break first;
  const files = [];
  const { page, errors } = await stage(browser, {
    viewport: { width: 960, height: 540 }, render: '&render=no-aa',
    before: (page) => page.on('request', (request) => { if (/hazmat|uruk-/.test(request.url())) files.push(request.url()); }),
  });
  if (shots) await page.exposeFunction('shot', async (name) => { await page.screenshot({ style: 'body > :not(#scene) { visibility:hidden !important }', path: `${shots}/${name}.png` }); });
  await page.evaluate((shots) => {
    const g = window.__game, z = g.zombies, V = g.camera.position.constructor;
    window.V = V;
    window.at = (x, d) => new V(x, g.terrain.height(x, d), d);
    window.look = (from, to) => { g.camera.position.set(...from); g.camera.lookAt(...to); g.camera.updateMatrixWorld(); };
    window.snap = async (name) => { if (!shots) return; z.group.visible = true; z.draw(g.camera, 0); g.renderer.render(g.scene, g.camera); await window.shot(name); };
    /** One of each family, by the number the events use: -1, 0, 1, 2. */
    window.FAMILIES = [['wilted', -1], ['beet', 0], ['spider', 1], ['thistle', 2]];
    // `tick` leaves the ground alone: the solid ground is brought back under the start, and `run` keeps it under what flies far.
    window.calm = () => { g.terrain.follow(0, 0); window.reset(); z.spawnIn = 1e9; };
    window.run = async (n) => {
      for (let i = 0; i < n; i += 3) {
        window.tick(Math.min(3, n - i));
        const p = g.vehicle.chassis.translation(), v = g.vehicle.chassis.linvel();
        g.terrain.follow(p.x, p.z, v);
        await new Promise((done) => setTimeout(done)); // the workers hand over the ground ahead
      }
    };
  }, shots);

  // --- Growth -----------------------------------------------------------------------------------------------------------
  const growth = await page.evaluate(() => {
    const z = window.__game.zombies, cast = z.casts.chiendent, breeds = [...cast.plain, ...cast.bands.flat()];
    return {
      kind: z.kind, plain: cast.plain.length, bands: cast.bands.map((band) => band.length), herds: z.herds.size, models: z.models.size,
      families: [cast.plain, ...cast.bands].map((list) => [...new Set(list.map((breed) => breed.family))].join()),
      triangles: breeds.map(({ blueprint }) => [blueprint.near, blueprint.mid, blueprint.far].map((mesh) => mesh.index.count / 3)),
      bones: breeds.map(({ blueprint }) => blueprint.design.bones.length),
      seeds: breeds.map(({ blueprint }) => blueprint.genome.seed),
    };
  });
  console.log('Poussés :', growth.plain, 'Flétris,', growth.bands.join(' + '), 'féroces ; triangles près/moyen/loin', JSON.stringify(growth.triangles));
  report('les quatre familles poussent au chargement, sans rien télécharger', {
    kind: growth.kind === 'chiendent', plain: growth.plain >= 3, bands: growth.bands.length === 3 && growth.bands.every((n) => n >= 2),
    families: growth.families.join(' ') === 'wilted beet spider thistle', herds: growth.herds >= growth.plain + growth.bands[0] + growth.bands[1] + growth.bands[2],
    noFile: files.length === 0 && growth.models === 0,
    budget: growth.triangles.every(([near, mid, far]) => near <= 4500 && mid <= 1800 && far <= 700 && near > mid && mid > far),
    bones: growth.bones.every((n) => n <= 32),
  });

  // --- Population -------------------------------------------------------------------------------------------------------
  const population = await page.evaluate(() => {
    const z = window.__game.zombies;
    window.tick(600);
    const families = {};
    for (const w of z.walkers) families[w.breed.family] = (families[w.breed.family] ?? 0) + 1;
    return { count: z.walkers.length, families, finite: z.walkers.every((w) => Number.isFinite(w.at.x + w.at.y + w.at.z)) };
  });
  console.log('Population après 10 s :', population.count, JSON.stringify(population.families));
  report('le désert se peuple de lui-même', { count: population.count >= 3 && population.count <= 60, wilted: population.families.wilted >= 3, finite: population.finite });

  // --- Impacts ----------------------------------------------------------------------------------------------------------
  for (const kmh of [30, 80, 150, 220, 300]) {
    const result = await page.evaluate(async (kmh) => {
      const g = window.__game, z = g.zombies, out = {};
      for (const [family, uruk] of window.FAMILIES) {
        window.calm();
        // One that wears something a blow can knock off, if this desert has one of that family.
        const pool = uruk < 0 ? z.cast.plain : z.cast.bands[uruk];
        const car = g.vehicle, depth = car.collider.halfExtents().z, breed = pool.find((one) => one.blueprint.design.loose?.length) ?? z.pick(uruk, 1, z.cast), design = breed.blueprint.design;
        const w = z.spawn(window.at(0, depth + 0.4 + design.long), breed);
        w.root.rotation.y = w.yaw = Math.PI;
        w.pause = true;
        const joints = g.world.impulseJoints.len();
        car.chassis.setLinvel({ x: 0, y: 0, z: kmh / 3.6 }, true);
        window.tick(Math.max(2, Math.ceil(0.9 / (kmh / 3.6 / 60)))); // long enough to cross the gap, whatever the speed
        const doll = z.fallen[0]?.doll, start = doll && { ...doll.position() };
        const hit = z.fallen.length, parts = doll?.size, made = g.world.impulseJoints.len() - joints;
        const stain = g.dirt.count.value, tone = g.dirt.tones[0].toArray(), bits = z.blood.flakes.mesh.count;
        let most = 0, finite = true, seen = false, shedFollow = true, end = start;
        // Thrown further than 92 m from the vehicle, a body is taken away: nothing of it may be asked after that.
        const there = () => z.fallen.some((entry) => entry.doll === doll);
        for (let k = 0; k < 6 && doll && there(); k++) {
          await window.run(20);
          if (!there()) break;
          const p = end = { ...doll.position() };
          most = Math.max(most, p.y - start.y);
          finite &&= doll.segments.every((s) => Number.isFinite(s.body.translation().x + s.body.rotation().w));
          if (k === 0 && kmh === 80) {
            window.look([p.x - 6.5, start.y + 1.6, p.z - 2], [p.x, Math.max(p.y, start.y) + 0.3, p.z]);
            await window.snap(`impact-${family}-${kmh}`);
          }
        }
        // Caught by a leg, it can be thrown 8 m up: more than these 2 s in the air. It is given the time to come down.
        for (let k = 0; k < 6 && doll && there() && !doll.landed; k++) {
          await window.run(20);
          if (there()) end = { ...doll.position() };
        }
        // Its bones follow its pieces: the furthest bone stays within the reach of the body.
        const kept = !!doll && there();
        if (kept) {
          window.look([end.x - 8, end.y + 2, end.z], [end.x, end.y, end.z]);
          z.draw(g.camera, 1 / 60);
          // All of them but the first, which stays where the creature stood: nothing is drawn with it. What it wore and
          // lost (a hat, a sign, a tyre) has flown its own way: that bone is held by its own body, to the centimetre.
          const core = new window.V().copy(doll.position()), flown = new Set(doll.loose.map((one) => one.bone));
          const bones = w.body.skeleton.bones.slice(1).filter((bone) => !flown.has(bone));
          seen = bones.every((bone) => bone.getWorldPosition(new window.V()).distanceTo(core) < design.tall + design.long * 2 + 1.5);
          shedFollow = doll.loose.every(({ bone, body, offset }) => {
            const held = new window.V().copy(offset).applyQuaternion(body.rotation()).add(body.translation());
            return Number.isFinite(held.x + held.y + held.z) && bone.getWorldPosition(new window.V()).distanceTo(held) < 0.02;
          });
        }
        const floor = end && g.terrain.height(end.x, end.z);
        out[family] = {
          hit, parts, expected: design.parts.length, joints: made, shed: doll?.shed ?? 0, wears: (design.loose ?? []).length, shedFollow, stain, sap: tone[1] > tone[0] * 0.3 || tone[2] > tone[0] * 0.2, bits, finite, seen,
          landed: kept && doll.landed, kept, travel: end ? +(end.z - start.z).toFixed(1) : 0, rise: +most.toFixed(2), rest: end ? +(end.y - floor).toFixed(2) : null, struck: doll?.struck,
        };
        z.clear();
        out[family].removed = g.world.impulseJoints.len() === joints;
      }
      return out;
    }, kmh);
    console.log(`${kmh} km/h`, JSON.stringify(result));
    for (const [family, r] of Object.entries(result)) report(`${family} percuté à ${kmh} km/h`, {
      hit: r.hit === 1, parts: r.parts === r.expected, joints: r.joints === r.expected - 1, stain: r.stain === 1, sap: r.sap, bits: r.bits > 0,
      finite: r.finite, bonesFollow: r.seen || !r.kept, shedFollow: r.shedFollow, shed: r.shed <= r.wears && (kmh < 80 || r.shed === r.wears), struck: !!r.struck, travel: r.travel > (kmh >= 80 ? 2 : 0.3), landed: r.landed || kmh >= 220,
      keptUnder200: r.kept || kmh >= 220, onTheGround: r.rest === null || (r.rest > -0.6 && (r.rest < 2.5 || kmh >= 150)), removed: r.removed,
    });
  }

  // --- A slow bump only pushes them aside --------------------------------------------------------------------------------
  const bump = await page.evaluate(() => {
    const g = window.__game, z = g.zombies, out = {};
    for (const [family, uruk] of window.FAMILIES) {
      window.calm();
      const car = g.vehicle, breed = z.pick(uruk, 0, z.cast), w = z.spawn(window.at(0, car.collider.halfExtents().z + breed.blueprint.design.long * 0.6), breed);
      w.root.rotation.y = w.yaw = Math.PI;
      w.pause = true;
      car.chassis.setLinvel({ x: 0, y: 0, z: 1.1 }, true);
      window.tick(8);
      out[family] = { standing: z.fallen.length === 0, pushedAside: w.cooldown > 0 };
    }
    return out;
  });
  console.log('À 4 km/h', JSON.stringify(bump));
  for (const [family, r] of Object.entries(bump)) report(`${family} : à 4 km/h le véhicule l'écarte sans le faucher`, r);

  // --- Bullets ----------------------------------------------------------------------------------------------------------
  const bullets = await page.evaluate(() => {
    const g = window.__game, z = g.zombies, out = {};
    for (const [family, uruk] of window.FAMILIES) {
      window.calm();
      const breed = z.pick(uruk, 2, z.cast), w = z.spawn(window.at(6, 12), breed), from = window.at(0, 12).add({ x: 0, y: 0.9, z: 0 });
      w.root.rotation.y = w.yaw = 0; // seen from the side
      w.pause = true;
      window.tick(1);
      const foe = { id: 0, at: new window.V(), tall: 0, wide: 0, menace: 0, hits: 0, uruk: false };
      const aim = new window.V(w.at.x, w.at.y + breed.torso, w.at.z).sub(from).normalize();
      const t = z.trace(from, aim, 60, foe), miss = z.trace(from, new window.V(0, 0, -1), 60, { ...foe, at: new window.V() });
      const point = from.clone().addScaledVector(aim, t), results = [], id = foe.id === w.life && foe.id > 0;
      for (let n = 0; n < breed.hits; n++) { results.push(z.shoot(foe.id, point, aim, 0, 1)); window.tick(2); }
      const doll = z.fallen[0]?.doll;
      window.tick(90);
      out[family] = {
        traced: Number.isFinite(t) && Math.abs(t - 6) < breed.long + 0.6, id, hits: foe.hits === breed.hits, missed: miss === Infinity,
        wide: foe.wide >= breed.wide * 0.9, results: results.join(), expected: [...Array(breed.hits - 1).fill('hurt'), 'down'].join(),
        fallen: z.fallen.length === 1, gone: !z.walkers.includes(w), landed: !!doll?.landed, again: z.shoot(foe.id, point, aim, 0, 1) === null,
        finite: !!doll && doll.segments.every((s) => Number.isFinite(s.body.translation().y)),
      };
    }
    return out;
  });
  console.log('Balles', JSON.stringify(bullets));
  for (const [family, r] of Object.entries(bullets)) report(`${family} sous les balles`, { ...r, results: r.results === r.expected, expected: true });

  // --- On foot: they come, they strike ----------------------------------------------------------------------------------
  const foot = await page.evaluate(() => {
    const g = window.__game, z = g.zombies, out = {};
    for (const [family, uruk] of window.FAMILIES) {
      window.calm();
      const car = g.vehicle, breed = z.pick(uruk, 0, z.cast), w = z.spawn(window.at(30, 14), breed);
      let shoves = 0;
      const prey = { position: window.at(30, 4).clone(), velocity: new window.V(), heading: 0, view: 0, hidden: false, state: 'walk', shove: () => { shoves++; } };
      const before = w.at.distanceTo(prey.position);
      window.look([18, prey.position.y + 4, 9], [30, prey.position.y + 0.5, 9]); // they only move their legs when someone watches
      let closest = before, phases = new Set(), finite = true;
      for (let k = 0; k < 900 && !shoves; k++) {
        z.before(car);
        g.world.step();
        z.step(car, g.dirt, 1 / 60, prey);
        if (k % 4 === 0) { z.draw(g.camera, 4 / 60); phases.add(Math.floor(w.phase * 8)); }
        closest = Math.min(closest, w.at.distanceTo(prey.position));
        finite &&= w.body.skeleton.bones.every((bone) => Number.isFinite(bone.quaternion.x + bone.position.x));
      }
      out[family] = { came: closest < breed.strike + 0.3, struck: shoves > 0, strides: phases.size >= 6, finite, standing: z.fallen.length === 0 };
    }
    return out;
  });
  console.log('À pied', JSON.stringify(foot));
  for (const [family, r] of Object.entries(foot)) report(`${family} poursuit et frappe Pete à pied`, r);

  // --- Each family has its ways -----------------------------------------------------------------------------------------
  const ways = await page.evaluate(() => {
    const g = window.__game, z = g.zombies, car = g.vehicle, out = {};
    const cast = z.cast, breeds = [...cast.plain, ...cast.bands.flat()];
    // What the genes say is what the game is told.
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    out.genes = breeds.every(({ family, blueprint, roars, flank, flock, slope, bounce, pack }) => {
      const { behavior, physics } = blueprint.genome;
      return family === 'beet' ? near(roars, 0.2 + 0.75 * behavior.temper) && flank === undefined && flock === undefined && slope === undefined
        : family === 'spider' ? near(flank, 0.25 + 0.75 * behavior.strafe) && roars === undefined && slope === undefined
        : family === 'thistle' ? near(flock, 0.3 + 0.6 * behavior.pack) && near(slope, 0.8 + 1.4 * behavior.slope) && near(bounce, physics.spring) && flank === undefined && pack[0] === 5 && pack[1] === 9
        : near(flock, 0.15 + 0.7 * behavior.pack) && flank === undefined && slope === undefined;
    });
    const play = (n, each) => { for (let k = 0; k < n; k++) { z.before(car); g.world.step(); z.step(car, g.dirt, 1 / 60); each?.(k); } };
    // A spider that has seen the vehicle does not come straight at it, and still gets to it.
    window.calm();
    const spider = z.spawn(window.at(0, 34), z.pick(1, 0, z.cast));
    let aside = 0, closest = Infinity;
    play(60 * 14, () => { aside = Math.max(aside, Math.abs(spider.at.x)); closest = Math.min(closest, Math.hypot(spider.at.x, spider.at.z)); });
    out.flank = { aside: +aside.toFixed(1), closest: +closest.toFixed(1), wanted: +spider.breed.flank.toFixed(2) };
    // A beet does: straight.
    window.calm();
    const beet = z.spawn(window.at(0, 34), z.pick(0, 0, z.cast));
    let wide = 0;
    // While it comes: once at the vehicle it finds its place around it, which is no longer the charge.
    play(60 * 5, () => { if (Math.hypot(beet.at.x, beet.at.z) > 8) wide = Math.max(wide, Math.abs(beet.at.x)); });
    out.straight = +wide.toFixed(1);
    // Two wilted ones that wander far from anyone drift back to each other, when they always feel like it.
    window.calm();
    const breed = z.pick(-1, 0, z.cast), kept = breed.flock, a = z.spawn(window.at(-9, 120), breed), b = z.spawn(window.at(9, 120), breed);
    breed.flock = 1;
    let least = Infinity;
    play(60 * 50, () => { least = Math.min(least, a.at.distanceTo(b.at)); });
    breed.flock = kept;
    out.flock = { least: +least.toFixed(1), chase: a.chase || b.chase };
    // A thistle rolls: its cage turns by as much as it goes, whatever it does on the way, and the bud in it stays upright.
    window.calm();
    const thistle = z.spawn(window.at(30, 44), z.pick(2, 0, z.cast)), design = thistle.breed.blueprint.design, cage = thistle.body.skeleton.bones[design.roll.bone], heart = thistle.body.skeleton.bones[design.at.heart];
    const prey = { position: window.at(30, 4).clone(), velocity: new window.V(), heading: 0, view: 0, hidden: false, state: 'walk', shove: () => {} };
    let turned = 0, gone = 0, last = null, tipped = 0, hops = 0;
    const before = thistle.at.clone(), up = new window.V();
    for (let k = 0; k < 60 * 5; k++) {
      z.before(car); g.world.step(); z.step(car, g.dirt, 1 / 60, prey);
      // Kept in the picture, from close: what is out of it is not posed, and its bones would say nothing.
      window.look([thistle.at.x - 9, thistle.at.y + 3, thistle.at.z], [thistle.at.x, thistle.at.y + 0.4, thistle.at.z]);
      z.draw(g.camera, 1 / 60);
      const rolling = !thistle.act && !thistle.pause && thistle.chase, angle = 2 * Math.atan2(cage.quaternion.x, cage.quaternion.w);
      if (rolling && last !== null) {
        let step = angle - last;
        step -= 2 * Math.PI * Math.round(step / (2 * Math.PI));
        turned += step;
        gone += Math.hypot(thistle.at.x - before.x, thistle.at.z - before.z);
        up.set(0, 1, 0).applyQuaternion(heart.getWorldQuaternion(new (heart.quaternion.constructor)()));
        tipped = Math.max(tipped, Math.acos(Math.min(1, up.y)));
        hops = Math.max(hops, thistle.body.skeleton.bones[design.at.body].position.y);
      }
      last = rolling ? angle : null;
      before.copy(thistle.at);
    }
    const radius = design.roll.radius * thistle.root.scale.x;
    out.roll = { gone: +gone.toFixed(1), turns: +(turned / (2 * Math.PI)).toFixed(2), slip: +(Math.abs(turned * radius - gone) / gone).toFixed(3), tipped: +tipped.toFixed(2) };
    // Down a slope it gathers speed, up one it labours; those that walk do not care.
    const paceAt = (w, grade) => { w.chase = true; w.cooldown = 0; w.grade = grade; return w.pace; };
    const walker = z.spawn(window.at(-20, 60), z.pick(-1, 0, z.cast));
    out.slope = { down: +paceAt(thistle, -0.2).toFixed(2), flat: +paceAt(thistle, 0).toFixed(2), up: +paceAt(thistle, 0.2).toFixed(2), others: paceAt(walker, -0.2) === paceAt(walker, 0.2) };
    return out;
  });
  console.log('Manières', JSON.stringify(ways));
  report('chaque famille a ses manières : la Mygale contourne, la Betterave fonce droit, les Flétris se regroupent', {
    genes: ways.genes, flank: ways.flank.aside > 2.5 && ways.flank.closest < 8, straight: ways.straight < 2.5, flock: ways.flock.least < 6 && !ways.flock.chase,
  });
  report('le Chardon roule sans glisser en jeu, le cœur droit, plus vite en descente qu’en montée', {
    rolled: ways.roll.gone > 12 && ways.roll.turns > 2, noSlip: ways.roll.slip < 0.05, upright: ways.roll.tipped < 0.6,
    downhill: ways.slope.down > ways.slope.flat * 1.1, uphill: ways.slope.up < ways.slope.flat * 0.9, others: ways.slope.others,
  });

  // --- Near, mid distance, far, hordes ----------------------------------------------------------------------------------
  const levels = await page.evaluate(async () => {
    const g = window.__game, z = g.zombies, out = {};
    window.calm();
    const breed = z.pick(-1, 0, z.cast), herd = z.herds.get(breed), w = z.spawn(window.at(0, 45), breed);
    window.look([0, g.terrain.height(0, 0) + 3, -6], [0, g.terrain.height(0, 45) + 1, 45]);
    z.draw(g.camera, 1 / 60);
    out.farBatched = !w.root.parent && herd.batch.count === 1;
    w.at.copy(window.at(0, 16));
    z.draw(g.camera, 1 / 60);
    out.midSkinned = w.root.parent === z.group && herd.batch.count === 0 && w.body.mid.visible && !w.body.near.visible;
    w.at.copy(window.at(0, 6));
    z.draw(g.camera, 1 / 60);
    out.nearSkinned = w.body.near.visible && !w.body.mid.visible && w.body.near.castShadow;
    // A horde: pictures only, the same one keeps its looks when it becomes real.
    window.calm();
    const m = new (g.camera.matrix.constructor)();
    let same = true;
    for (let k = 0; k < 120; k++) {
      const uruk = (k % 4) - 1, p = window.at(-30 + (k % 20) * 3, 40 + Math.floor(k / 20) * 3);
      m.makeTranslation(p.x, p.y, p.z);
      z.figure(uruk, m, k % 2 ? 'walk' : 'chase', k * 0.37, k, uruk < 0 ? 0.7 : 3);
      if (k < 9) { z.summon(p, { uruk, who: k }); same &&= z.walkers.at(-1).breed === z.pick(uruk, k, z.cast); }
    }
    let drawn = 0;
    const counts = [...z.herds.values()].map((h) => h.count);
    for (const count of counts) drawn += count;
    out.figures = drawn === 120;
    out.sameLooks = same;
    window.look([0, g.terrain.height(0, 0) + 6, 0], [0, g.terrain.height(0, 45), 45]);
    await window.snap('horde');
    z.draw(g.camera, 1 / 60);
    out.flushed = [...z.herds.values()].every((h) => h.count === 0);
    return out;
  });
  report('près, à mi-distance, loin et en horde', levels);

  // --- The setting ------------------------------------------------------------------------------------------------------
  const setting = await page.evaluate(async () => {
    const g = window.__game, z = g.zombies, cases = {};
    const radio = (value) => document.querySelector(`input[name="zombies"][value="${value}"]`).click();
    window.calm();
    z.spawnIn = 0;
    cases.none = localStorage.getItem('raptor-drive:zombies') === null;
    cases.shown = document.querySelector('input[name="zombies"]:checked').value === 'on';
    const car = g.vehicle, w = z.spawn(window.at(0, car.collider.halfExtents().z + 1), z.pick(0, 0, z.cast));
    w.pause = true;
    car.chassis.setLinvel({ x: 0, y: 0, z: 25 }, true);
    window.tick(3);
    cases.hit = z.fallen.length === 1;
    radio('off');
    window.tick();
    cases.off = !z.enabled && !z.walkers.length && !z.fallen.length && !g.world.impulseJoints.len() && !g.dirt.count.value && localStorage.getItem('raptor-drive:zombies') === 'off';
    radio('classic');
    await z.ready;
    window.tick(300);
    cases.classic = z.enabled && z.kind === 'classic' && z.walkers.length >= 3 && z.walkers.every((w) => !w.breed.blueprint) && localStorage.getItem('raptor-drive:zombies') === 'classic';
    radio('on');
    await z.ready; // with those of Bestiarium, which this page had not read
    window.tick(300);
    cases.back = z.enabled && z.kind === 'both' && z.walkers.length >= 3 && z.walkers.every((w) => !!w.breed.blueprint) && localStorage.getItem('raptor-drive:zombies') === 'on';
    return cases;
  });
  report('le réglage « Créatures hostiles » : Chiendent, anciens modèles, aucune', setting);
  report('aucune erreur dans la console', { errors: errors.length === 0 || errors.join(' | ') });
  await page.close();
  }

  // --- The demonstration link -------------------------------------------------------------------------------------------
  const demo = await stage(browser, { viewport: { width: 960, height: 540 }, render: '&render=no-aa&chiendent', hostiles: 'chiendent' });
  const shown = await demo.page.evaluate(async () => {
    const g = window.__game, z = g.zombies;
    window.tick(2); // the game starts
    const car = g.vehicle.body.position, families = {};
    for (const w of z.walkers) if (w.at.distanceTo(car) < 40) families[w.breed.family] = (families[w.breed.family] ?? 0) + 1;
    return { families, untouched: localStorage.getItem('raptor-drive:zombies') === null, once: !z.demo };
  });
  console.log('Lien ?chiendent :', JSON.stringify(shown.families));
  report('le lien ?chiendent montre les quatre familles sans toucher aux préférences', {
    wilted: shown.families.wilted >= 2, beet: shown.families.beet >= 2, spider: shown.families.spider >= 2, thistle: shown.families.thistle >= 2, untouched: shown.untouched, once: shown.once,
    errors: demo.errors.length === 0 || demo.errors.join(' | '),
  });

  // --- Each desert has its own, and another world has others ----------------------------------------------------------------
  const regions = await demo.page.evaluate(async () => {
    const g = window.__game, z = g.zombies, out = {};
    const all = (cast) => [...cast.plain, ...cast.bands.flat()], dusts = (cast) => [...new Set(all(cast).map((b) => b.blueprint.genome.appearance.dust))].join();
    const until = async (done) => { for (let i = 0; i < 1500 && !done(); i++) await new Promise((r) => setTimeout(r, 20)); return done(); };
    z.clear();
    z.spawnIn = 1e9;
    const here = g.vehicle.body.position, home = z.climateAt(here.x, here.z), other = (home + 2) % 6, first = z.casts.chiendent;
    out.home = dusts(first) === String(home) && z.tribes[home] === first;
    // While another desert grows, nobody of it is shown: never those of the desert of the start in its place.
    out.nobody = !z.tribes[other] && z.from(other) === undefined && z.summon(here.clone().setZ(here.z + 30), { home: other }) === false;
    out.grown = !!(await until(() => z.tribes[other]));
    const cast = z.tribes[other];
    out.dust = !!cast && dusts(cast) === String(other) && cast.plain.length >= 2 && cast.bands.length === 3;
    out.herds = z.herds.size === all(first).length + (cast ? all(cast).length : 0);
    // A horde born there keeps its looks here.
    const m = new (g.camera.matrix.constructor)().makeTranslation(here.x, here.y, here.z + 30);
    z.figure(-1, m, 'walk', 0, 3, 0.7, other);
    out.keeps = !!cast && z.herds.get(cast.plain[3 % cast.plain.length]).count === 1;
    z.figure(-1, m, 'walk', 0, 3, 0.7);
    out.local = z.herds.get(first.plain[3 % first.plain.length]).count === (cast && cast.plain[3 % cast.plain.length] === first.plain[3 % first.plain.length] ? 2 : 1);
    for (const herd of z.herds.values()) herd.flush();
    // Another world: those of the one left are let go of, and it grows its own.
    const seeds = all(first).map((b) => b.blueprint.genome.seed).join(), before = g.terrain.generator.seed;
    z.spawn(here.clone().setZ(here.z + 30).setY(g.terrain.height(here.x, here.z + 30)), first.plain[0]);
    g.terrain.change(before + 1);
    window.tick(1);
    out.left = !z.casts.chiendent && !z.walkers.length && !z.tribes.some(Boolean) && z.herds.size === 0;
    out.again = !!(await until(() => { window.tick(1); return z.casts.chiendent; })) && z.grownFor === before + 1;
    const next = z.casts.chiendent;
    out.others = !!next && all(next).map((b) => b.blueprint.genome.seed).join() !== seeds;
    out.freed = !!next && z.herds.size === all(next).length && z.tribes.filter(Boolean).length === 1 && z.tribes.indexOf(next) === z.climateAt(0, 0); // where a vehicle lands in another world
    return out;
  });
  report('chaque désert a ses créatures, une horde garde les siennes, un autre monde en a d’autres', { ...regions, errors: demo.errors.length === 0 || demo.errors.join(' | ') });
} finally {
  await browser.close();
}
console.log(failed.length ? `${failed.length} vérification(s) en échec` : 'Tout est bon');
assert.deepEqual(failed, []);
