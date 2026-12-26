// The laboratory of the creatures, used as someone at its desk would: every control, every trial, then its pictures.
//   node tools/check-lab.mjs [address] [folder for the pictures] [--card]
// Without an address, the build of `dist` is previewed. `--card` draws on the graphics card (Chrome on Windows).
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2), card = args.includes('--card');
const [given, dir = 'bench-results/lab'] = args.filter((arg) => !arg.startsWith('--'));
await mkdir(dir, { recursive: true });
const server = given ? null : await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const address = given ?? server.resolvedUrls.local[0];
const browser = card ? await launchOnCard() : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const failed = [];
const report = (name, cases) => {
  const wrong = Object.entries(cases).filter(([, fine]) => fine !== true);
  console.log(wrong.length ? 'ÉCHEC' : 'ok   ', name, wrong.length ? JSON.stringify(Object.fromEntries(wrong)) : '');
  if (wrong.length) failed.push(name);
};

/** What the checks do with their hands: press a button, tick a box, move a slider, read a measure, let time pass. */
const hands = () => {
  const all = (selector) => [...document.querySelectorAll(selector)];
  const need = (found, what) => { if (!found) throw new Error(`pas de ${what}`); return found; };
  window.ui = {
    button: (text) => all('#panel button').find((one) => one.textContent === text),
    press: (text) => need(window.ui.button(text), `bouton « ${text} »`).click(),
    tick: (text) => need(all('#panel label.check').find((one) => one.textContent === text), `case « ${text} »`).querySelector('input').click(),
    control: (text) => need(all('#panel label.range').find((one) => one.querySelector('span').textContent === text), `réglage « ${text} »`).querySelector('input, select'),
    set: (input, value) => { input.value = String(value); input.dispatchEvent(new Event(input.type === 'range' ? 'input' : 'change', { bubbles: true })); },
    fact: (name) => all('#panel dt').find((one) => one.textContent === name)?.nextElementSibling.textContent ?? null,
    facts: () => Object.fromEntries(all('#panel dt').map((one) => [one.textContent, one.nextElementSibling.textContent])),
    frames: (count) => new Promise((done) => { const step = () => (count-- > 0 ? requestAnimationFrame(step) : done()); step(); }),
    /** Time passes at the desk without waiting for it: the same steps as its own clock would make. */
    run: (seconds) => { for (let k = 0; k < seconds * 60; k++) window.desk.advance(1 / 60); },
    /** Where a point of the bench is in the window. */
    where: (x, y, z) => {
      const { camera } = window.desk, area = window.desk.area(), at = camera.position.clone().set(x, y, z).project(camera);
      return [area.x + ((at.x + 1) / 2) * area.width, area.top + ((1 - at.y) / 2) * area.height];
    },
    bones: () => window.lab.shown[0].body.skeleton.bones.map((bone) => bone.quaternion.toArray().map((v) => v.toFixed(3)).join()).join(';'),
  };
};

async function visit(query = '', viewport = { width: 1500, height: 900 }, touch = false) {
  const context = await browser.newContext({ viewport, hasTouch: touch }), page = await context.newPage(), errors = [], missing = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  page.on('console', (m) => { if ((m.type() === 'error' || /Multiple instances/.test(m.text())) && !/GL Driver|GPU stall/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('response', (r) => { if (r.status() >= 400) missing.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(hands);
  await page.goto(`${address}creature-lab.html${query}`);
  return { page, errors, missing, close: () => context.close() };
}
const ready = (page) => page.waitForFunction(() => window.desk && window.lab.shown.length > 0, null, { timeout: 180000 });
const clean = (visit) => ({ missing: visit.missing.length === 0 || visit.missing.join(' | '), errors: visit.errors.length === 0 || visit.errors.join(' | ') });

try {
  console.log('Adresse :', address, card ? '(carte graphique)' : '(rendu logiciel)');
  const desk = await visit(), { page } = desk;
  await ready(page);

  // --- It opens ---------------------------------------------------------------------------------------------------------------
  const opened = await page.evaluate(() => ({
    titles: [...document.querySelectorAll('#panel h2')].map((one) => one.textContent), shown: window.lab.shown.length, pete: window.lab.figure.root.visible,
    plan: window.desk.genome.plan, seed: window.desk.genome.seed, facts: window.ui.facts(),
  }));
  console.log('Mesures à l’ouverture :', JSON.stringify(opened.facts));
  report('le labo s’ouvre sur une créature, à côté de Pete', {
    titles: opened.titles.join() === 'Créature,Gènes,Animation,Affichage,Essais,Mesures,Génome' || opened.titles.join(), shown: opened.shown === 1, pete: opened.pete,
    creature: opened.plan === 'wilted' && opened.seed === 1, triangles: /^\d+ · \d+ · \d+$/.test(opened.facts.Triangles ?? '') || opened.facts.Triangles, ...clean(desk),
  });
  await page.screenshot({ path: `${dir}/opening.png` });

  // --- Choosing a creature --------------------------------------------------------------------------------------------------
  const chosen = await page.evaluate(async () => {
    const { ui, desk, lab } = window, same = (genome) => lab.encode(desk.genome) === lab.encode(genome), out = {};
    ui.press('Betterave');
    out.family = desk.genome.plan === 'beet' && desk.genome.seed === 1 && same(lab.born('beet', 1));
    ui.set(document.querySelector('#panel input[type=number]'), 7);
    out.seed = same(lab.born('beet', 7));
    ui.press('Au hasard');
    out.random = desk.genome.plan === 'beet' && desk.genome.seed !== 7 && same(lab.born('beet', desk.genome.seed));
    const bank = document.querySelector('#panel select');
    out.bank = bank.options.length;
    ui.set(bank, 'spider:3');
    out.banked = desk.genome.plan === 'spider' && !desk.edited && lab.unfit(desk.genome).length === 0 && /Mygale/.test(ui.fact('Famille'));
    out.shown = lab.shown.length === 1 && lab.shown[0].blueprint.genome.plan === 'spider';
    return out;
  });
  report('famille, graine, hasard, banque', { family: chosen.family, seed: chosen.seed, random: chosen.random, bank: chosen.bank === 145 || chosen.bank, banked: chosen.banked, shown: chosen.shown });

  // --- Its genes, one control each ------------------------------------------------------------------------------------------
  const genes = await page.evaluate(async () => {
    const { ui, desk, lab } = window, out = {};
    for (const [plan, label] of [['wilted', 'Flétri'], ['beet', 'Betterave'], ['spider', 'Mygale'], ['thistle', 'Chardon']]) {
      ui.press(label);
      const genome = desk.genome, count = ['anatomy', 'morphology', 'gait', 'physics', 'appearance', 'behavior', 'gear'].reduce((sum, section) => sum + Object.keys(genome[section]).length, 0);
      const size = ({ design }) => [design.tall, design.wide, design.long].map((v) => v.toFixed(4)).join();
      const controls = [...document.querySelectorAll('#panel details .range')], before = lab.shown[0].blueprint, was = size(before);
      const first = document.querySelector('#panel details[data-section=morphology] input[type=range]'), name = first.closest('label').title.split(' : ')[0];
      // Pushed to its end, a gene lands where the generator lets it: a short thick body cannot be as long as the longest.
      const want = desk.tidy({ ...genome, morphology: { ...genome.morphology, [name]: Number(first.max) } }).morphology[name];
      ui.set(first, first.max);
      await ui.frames(3);
      const grown = lab.shown[0].blueprint, moved = desk.genome.morphology[name];
      const list = document.querySelector('#panel details[data-section=appearance] select'), variety = list.closest('label').title.split(' : ')[0];
      ui.set(list, list.options[list.options.length - 1].value);
      await ui.frames(3);
      out[plan] = {
        controls: controls.length === count || `${controls.length} réglages pour ${count} gènes`, moved: (Math.abs(moved - want) < 1e-9 && moved > Number(first.min)) || moved, regrown: grown !== before && size(grown) !== was,
        listed: desk.genome.appearance[variety] === Number(list.value), edited: desk.edited && /modifié/.test(ui.fact('Famille')), fit: lab.unfit(desk.genome).length === 0 || lab.unfit(desk.genome),
        // A slider shows no finer than its step.
        followed: Math.abs(Number(first.value) - desk.genome.morphology[name]) <= Number(first.step) / 2 + 1e-9,
      };
      ui.press('Revenir à la graine');
      out[plan].back = !desk.edited && lab.encode(desk.genome) === lab.encode(lab.born(plan, desk.genome.seed));
    }
    return out;
  });
  for (const [plan, cases] of Object.entries(genes)) report(`gènes : ${plan}`, cases);

  // --- What is shown --------------------------------------------------------------------------------------------------------
  const display = await page.evaluate(async () => {
    const { ui, desk, lab } = window, out = {};
    ui.press('Betterave');
    ui.press('Marche');
    for (const box of ['Squelette', 'Pièces physiques', 'Articulations', 'Appuis']) ui.tick(box);
    await ui.frames(3);
    const overlay = lab.scene.children.filter((one) => one.isGroup).flatMap((group) => group.children).filter((one) => one.renderOrder === 10);
    out.overlay = overlay.length > 0 && overlay.every((one) => one.visible) || `${overlay.filter((one) => one.visible).length}/${overlay.length}`;
    out.shows = Object.values(desk.shows).every(Boolean);
    return out;
  });
  await page.screenshot({ path: `${dir}/under-the-skin.png` });
  Object.assign(display, await page.evaluate(async () => {
    const { ui, desk, lab } = window, out = {}, body = lab.shown[0].body;
    for (const box of ['Squelette', 'Pièces physiques', 'Articulations', 'Appuis']) ui.tick(box);
    out.hidden = Object.values(desk.shows).every((on) => !on);
    ui.tick('Pose de repos');
    await ui.frames(2);
    out.rest = lab.state.rest && body.skeleton.bones.every((bone) => Math.abs(bone.quaternion.w) > 0.99999);
    ui.tick('Pose de repos');
    ui.tick('Silhouette');
    await ui.frames(2);
    out.silhouette = lab.state.silhouette;
    ui.tick('Silhouette');
    ui.tick('Fil de fer');
    out.wire = lab.state.wire;
    ui.tick('Fil de fer');
    ui.press('Lointain');
    await ui.frames(2);
    out.far = lab.state.level === 2 && !body.near.visible;
    ui.press('Moyen');
    await ui.frames(2);
    out.mid = lab.state.level === 1 && body.mid.visible && !body.near.visible;
    ui.press('Proche');
    await ui.frames(2);
    out.near = lab.state.level === 0 && body.near.visible;
    ui.tick('Pete');
    out.alone = !lab.figure.root.visible;
    ui.tick('Pete');
    out.pete = lab.figure.root.visible;
    return out;
  }));
  report('squelette, pièces, articulations, appuis, repos, silhouette, niveaux de détail, Pete', display);

  // --- How it moves ----------------------------------------------------------------------------------------------------------
  const motion = await page.evaluate(async () => {
    const { ui, desk, lab } = window, out = {}, poses = {};
    ui.press('Flétri');
    for (const mode of ['Repos', 'Marche', 'Poursuite', 'Menace', 'Attaque']) { ui.press(mode); await ui.frames(8); poses[mode] = `${lab.state.mode} ${ui.bones()}`; }
    out.modes = new Set(Object.values(poses)).size === 5 && Object.values(poses).map((pose) => pose.split(' ')[0]).join() === 'idle,walk,chase,roar,attack';
    ui.press('Marche');
    ui.press('Pause');
    const paused = ui.bones();
    await ui.frames(6);
    out.paused = !lab.state.playing && ui.bones() === paused && !!ui.button('Lecture');
    ui.press('Image suivante');
    out.stepped = ui.bones() !== paused;
    ui.set(ui.control('Vitesse du temps'), 0.25);
    out.slow = lab.state.speed === 0.25;
    ui.set(ui.control('Vitesse du temps'), 1);
    ui.set(ui.control('Allure (m/s)'), 3);
    out.pace = lab.state.pace === 3;
    ui.set(ui.control('Allure (m/s)'), 0);
    // It really walks its lane, and its feet stay where they are put down.
    ui.tick('Avance');
    out.slides = {};
    for (const [label, plan] of [['Flétri', 'wilted'], ['Betterave', 'beet'], ['Mygale', 'spider']]) for (const seed of [1, 2, 3]) {
      desk.put(lab.born(plan, seed));
      for (const mode of ['Marche', 'Poursuite']) {
        ui.press(mode);
        desk.slide.slid = desk.slide.walked = 0;
        desk.slide.feet.length = 0;
        const from = lab.shown[0].body.root.position.z;
        ui.run(6);
        const slid = (desk.slide.slid / desk.slide.walked / lab.shown[0].blueprint.design.legs.length) * 100;
        out.slides[`${label} ${seed} ${mode}`] = +slid.toFixed(2);
        if (lab.shown[0].body.root.position.z === from) out.walks = `${label} ${seed} ne bouge pas`;
      }
    }
    ui.run(2);
    await ui.frames(3);
    out.measure = ui.fact('Pieds qui glissent');
    // What rolls has no foot: the ground under its cage stays where it is, hops or not.
    for (const seed of [1, 2, 3]) {
      desk.put(lab.born('thistle', seed));
      for (const mode of ['Marche', 'Poursuite']) {
        ui.press(mode);
        desk.slide.slid = desk.slide.walked = 0;
        desk.slide.turned = NaN;
        const from = lab.shown[0].body.root.position.z;
        ui.run(6);
        out.slides[`Chardon ${seed} ${mode}`] = +((desk.slide.slid / desk.slide.walked) * 100).toFixed(2);
        if (lab.shown[0].body.root.position.z === from) out.walks = `Chardon ${seed} ne bouge pas`;
      }
    }
    out.walks ??= true;
    ui.run(2);
    await ui.frames(3);
    out.rolling = ui.fact('Roulement qui glisse');
    ui.tick('Avance');
    ui.run(0.1);
    out.home = lab.shown[0].body.root.position.z === 0;
    ui.press('Lecture');
    ui.press('Repos');
    return out;
  });
  const slides = Object.values(motion.slides), worst = Math.max(...slides);
  console.log('Glissement des pieds (cm par mètre et par patte) :', JSON.stringify(motion.slides));
  report('modes, pause, image par image, ralenti, allure, marche réelle sans glisser', {
    modes: motion.modes, paused: motion.paused, stepped: motion.stepped, slow: motion.slow, pace: motion.pace, walks: motion.walks,
    feet: worst < 5 || `jusqu’à ${worst} cm par mètre`, measure: /cm par mètre/.test(motion.measure ?? '') || motion.measure, rolling: /cm par mètre/.test(motion.rolling ?? '') || String(motion.rolling), home: motion.home,
  });

  // --- The choice made by eye -----------------------------------------------------------------------------------------------
  const aside = await page.evaluate(() => {
    const { ui, desk } = window, out = {}, read = () => JSON.parse(localStorage.getItem('chiendent-selection') ?? '{}');
    localStorage.removeItem('chiendent-selection');
    ui.press('Au hasard');
    out.newborn = ui.button('Écarter de la banque')?.disabled === true; // only what is in the bank can be set aside
    const banked = document.querySelector('#panel select option[value^="spider:"]');
    banked.parentElement.value = banked.value;
    banked.parentElement.dispatchEvent(new Event('change'));
    const seed = desk.genome.seed;
    ui.press('Écarter de la banque');
    out.aside = read().spider?.[0] === seed && !!ui.button('Reprendre dans la banque') && !!ui.button('Copier la sélection (1)');
    ui.press('Reprendre dans la banque');
    out.back = Object.keys(read()).length === 0 && !!ui.button('Écarter de la banque') && ui.button('Copier la sélection (0)')?.disabled === true;
    return out;
  });
  report('choix à l’œil : écarter un génome de la banque, le reprendre, copier la sélection', aside);

  // --- What happens when it is hit -----------------------------------------------------------------------------------------
  for (const [label, plan] of [['Flétri', 'wilted'], ['Betterave', 'beet'], ['Mygale', 'spider'], ['Chardon', 'thistle']]) {
    const trials = await page.evaluate(async (label) => {
      const { ui, desk, lab } = window, out = {}, { trial } = desk;
      ui.press(label);
      ui.press('Pause');
      const home = lab.shown[0].body.root.position.clone();
      /** Until nothing moves any more, 40 s of the trial at most. */
      const settle = () => { for (let k = 0; k < 2400 && !(trial.outcome && trial.outcome.rest !== null); k++) desk.advance(1 / 60); return { ...trial.outcome, y: trial.at?.y }; };
      for (const [side, speed] of [['De face', 80], ['De flanc', 150], ['De dos', 300]]) {
        ui.set(ui.control('Vitesse du choc'), speed);
        ui.press(side);
        ui.press('Choc');
        out[`${side} ${speed}`] = settle();
        ui.press('Relever');
        out[`${side} ${speed}`].up = !trial.busy && !desk.subject().busy && lab.shown[0].body.root.position.distanceTo(home) < 1e-6;
      }
      ui.set(ui.control('Vitesse du choc'), 5);
      ui.press('De face');
      ui.press('Choc');
      ui.run(8);
      out.slow = { down: trial.down, busy: trial.busy, told: trial.outcome?.struck ?? null };
      ui.press('Chute');
      out.fall = settle();
      ui.press('Relever');
      out.stains = trial.group.children.find((one) => one.isInstancedMesh).count;
      ui.press('Nettoyer le sol');
      out.cleaned = trial.group.children.find((one) => one.isInstancedMesh).count;
      // A bullet: the button, then a real click on its body.
      ui.press('Tirer (cliquer la cible)');
      await ui.frames(2);
      // At the middle of its biggest piece, where its bones hold it now: its heart may sit between two of them.
      const one = lab.shown[0], { design } = one.blueprint, part = design.parts[0], bone = one.body.skeleton.bones[part.bone];
      const middle = part.tip.clone().sub(design.bones[part.bone].at).multiplyScalar(0.5).applyMatrix4(bone.matrixWorld);
      out.target = ui.where(middle.x, middle.y, middle.z);
      return out;
    }, label);
    await page.mouse.click(trials.target[0], trials.target[1]);
    const shot = await page.evaluate(async () => {
      const { ui, desk } = window, { trial } = desk, down = trial.down, name = trial.outcome?.trial;
      for (let k = 0; k < 1500 && !(trial.outcome && trial.outcome.rest !== null); k++) desk.advance(1 / 60);
      const outcome = { ...trial.outcome, down, name };
      return outcome;
    });
    await page.screenshot({ path: `${dir}/shot-${plan}.png` });
    await page.evaluate(() => { window.ui.press('Relever'); window.ui.press('Lecture'); });
    const hits = Object.entries(trials).filter(([name]) => /^De /.test(name));
    console.log(`Essais ${label} :`, hits.map(([name, hit]) => `${name} km/h → ${hit.pieces} pièces, ${hit.far.toFixed(1)} m, ${hit.high.toFixed(1)} m de haut, immobile en ${hit.rest?.toFixed(1)} s`).join(' | '), `| chute : immobile en ${trials.fall.rest?.toFixed(1)} s | tir : ${shot.far?.toFixed(1)} m`);
    report(`essais : ${label}`, {
      ...Object.fromEntries(hits.map(([name, hit]) => [name, (hit.pieces >= 6 && hit.joints === hit.pieces - 1 && hit.far > 2 && hit.far < 1500 && hit.rest !== null && hit.y > -0.2 && hit.high < 40 && hit.up) || JSON.stringify(hit)])),
      slow: (!trials.slow.down && !trials.slow.busy && /rien/.test(trials.slow.told ?? '')) || JSON.stringify(trials.slow),
      fall: (trials.fall.pieces >= 6 && trials.fall.rest !== null && trials.fall.y > -0.2 && trials.fall.far < 6) || JSON.stringify(trials.fall),
      stains: trials.stains > 0 || trials.stains, cleaned: trials.cleaned === 0,
      shot: (shot.down && shot.name === 'Tir' && shot.pieces >= 6 && shot.rest !== null && shot.far > 0.3 && shot.far < 30) || JSON.stringify(shot),
    });
  }

  // --- Its genome, out and back in -----------------------------------------------------------------------------------------
  const papers = await page.evaluate(async () => {
    const { ui, desk, lab } = window, out = {}, text = document.querySelector('#panel textarea'), said = () => document.querySelector('#panel .said').textContent;
    desk.put(lab.born('beet', 21));
    out.written = text.value === lab.encode(desk.genome);
    const other = lab.born('spider', 9);
    text.value = lab.encode(other);
    ui.press('Importer');
    out.read = lab.encode(desk.genome) === lab.encode(other) && said() === 'Importé' && lab.shown[0].blueprint.genome.plan === 'spider';
    text.value = '{"not": "a genome"';
    ui.press('Importer');
    out.refused = lab.encode(desk.genome) === lab.encode(other) && said() !== 'Importé' && said().length > 0;
    const wild = JSON.parse(lab.encode(other));
    wild.morphology[Object.keys(wild.morphology)[0]] = 1e6;
    text.value = JSON.stringify(wild);
    ui.press('Importer');
    out.bounded = lab.unfit(desk.genome).length === 0 && Object.values(desk.genome.morphology)[0] < 1e3;
    out.said = said();
    return out;
  });
  report('génome : écrit, relu, refusé s’il est illisible, borné s’il déborde', { written: papers.written, read: papers.read, refused: papers.refused, bounded: papers.bounded || papers.said, ...clean(desk) });

  // --- Several at once -------------------------------------------------------------------------------------------------------
  const people = await page.evaluate(async () => {
    const { ui, desk, lab } = window, out = {};
    ui.set(document.querySelectorAll('#panel input[type=number]')[1], 615270);
    ui.set(document.querySelectorAll('#panel select')[1], 5);
    ui.press('Son peuple');
    await ui.frames(3);
    out.count = lab.shown.length;
    out.plans = [...new Set(lab.shown.map((one) => one.blueprint.genome.plan))].sort().join();
    out.gallery = desk.gallery?.length === lab.shown.length;
    const pick = Math.min(3, lab.shown.length - 1), one = lab.shown[pick], at = one.body.root.position;
    out.pick = pick;
    out.picked = lab.encode(desk.gallery[pick]);
    out.target = ui.where(at.x, one.blueprint.design.heart.y, at.z);
    return out;
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/people.png` });
  await page.mouse.click(people.target[0], people.target[1]);
  const picked = await page.evaluate(async (expected) => {
    const { ui, desk, lab } = window, out = { single: !desk.gallery && lab.shown.length === 1, same: lab.encode(desk.genome) === expected };
    ui.press('12 au hasard');
    await ui.frames(2);
    out.random = lab.shown.length;
    ui.press('Toute la banque');
    await ui.frames(2);
    out.bank = lab.shown.length;
    out.fit = lab.shown.every((one) => lab.unfit(one.blueprint.genome).length === 0);
    return out;
  }, people.picked);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/bank.png` });
  report('peuple d’un désert, clic sur une créature, 12 au hasard, toute la banque', {
    people: (people.count >= 6 && people.gallery) || people.count, plans: people.plans.split(',').length >= 2 || people.plans, single: picked.single, same: picked.same,
    random: picked.random === 12 || picked.random, bank: picked.bank === 36 || picked.bank, fit: picked.fit, ...clean(desk),
  });
  await desk.close();

  // --- From the address ------------------------------------------------------------------------------------------------------
  const asked = {};
  for (const [name, query, check] of [
    ['seed', '?plan=beet&seed=17', () => window.desk.genome.plan === 'beet' && window.desk.genome.seed === 17 && window.lab.shown.length === 1],
    ['bank', '?bank=spider:4', () => window.desk.genome.plan === 'spider' && window.lab.unfit(window.desk.genome).length === 0 && !window.desk.gallery],
    ['seeds', '?plan=wilted&seeds=1,2,3', () => window.desk.gallery?.length === 3 && window.lab.shown.every((one) => one.blueprint.genome.plan === 'wilted')],
  ]) {
    const one = await visit(query);
    await ready(one.page);
    asked[name] = (await one.page.evaluate(check)) && clean(one).errors === true;
    await one.close();
  }
  report('créature demandée par l’adresse', asked);

  // --- On a telephone ---------------------------------------------------------------------------------------------------------
  const phone = await visit('?plan=spider&seed=5', { width: 390, height: 844 }, true);
  await ready(phone.page);
  await phone.page.waitForTimeout(500);
  const small = await phone.page.evaluate(() => {
    const panel = document.querySelector('#panel').getBoundingClientRect(), area = window.desk.area(), one = window.lab.shown[0];
    const heart = one.blueprint.design.heart.clone().applyMatrix4(one.body.root.matrixWorld), [x, y] = window.ui.where(heart.x, heart.y, heart.z);
    const short = [...document.querySelectorAll('#panel button, #panel select, #panel input[type=number]')].filter((control) => control.getBoundingClientRect().height < 30).length;
    return { under: panel.top >= area.height - 1 && panel.width === innerWidth, room: area.height, seen: x > 0 && x < innerWidth && y > 0 && y < area.height, short, wide: document.documentElement.scrollWidth <= innerWidth };
  });
  await phone.page.screenshot({ path: `${dir}/phone.png` });
  report('sur un téléphone : le panneau passe sous la créature', { under: small.under, room: small.room >= 300 || small.room, seen: small.seen, controls: small.short === 0 || `${small.short} commandes de moins de 30 px`, wide: small.wide, ...clean(phone) });
  await phone.close();

  // --- Its pictures, driven by a script ----------------------------------------------------------------------------------
  const bare = await visit('?bare&still');
  await bare.page.waitForFunction(() => window.lab?.figure.root.children.length > 0, null, { timeout: 180000 });
  const pictures = await bare.page.evaluate(() => {
    const { lab } = window, flaws = lab.row('beet', [1, 2, 3]);
    lab.state.mode = 'walk';
    lab.frame(0.2);
    lab.shoot(['front', 'side', 'back', 'quarter'], 2);
    return { desk: window.desk === undefined, panel: getComputedStyle(document.querySelector('#panel')).display === 'none', shown: lab.shown.length, flaws: flaws.every((list) => list.length === 0), count: lab.count() };
  });
  await bare.page.screenshot({ path: `${dir}/pictures.png` });
  report('les planches pilotées par script marchent toujours, sans le pupitre', { desk: pictures.desk, panel: pictures.panel, shown: pictures.shown === 3, flaws: pictures.flaws, count: !!pictures.count, ...clean(bare) });
  await bare.close();
} finally {
  await browser.close();
  await server?.close();
}
console.log(failed.length ? `\n${failed.length} contrôle(s) en échec : ${failed.join(' ; ')}` : '\nTout est bon');
process.exit(failed.length ? 1 : 0);
