import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Mode } from '../anatomy';
import bank from '../bank.json';
import type { Body } from '../body';
import { born, SPECIES, unfit, type Grown } from '../blueprint';
import { breedOf } from '../breed';
import { complete, copy, decode, encode, repair, SECTIONS, type Gene, type Genome, type Plan, type Section } from '../genome';
import { roster } from '../roster';
import { GROUNDED, Overlay, type Shows } from './overlay';
import { Trial, type Side } from './trial';

/** What the page of the laboratory lends to its desk: the scene and the creatures lined up in it. */
export interface Bench {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  figure: { root: THREE.Object3D };
  ground: THREE.Object3D;
  sun: THREE.DirectionalLight;
  state: { mode: Mode; pace: number; playing: boolean; speed: number; silhouette: boolean; wire: boolean; level: number; rest: boolean; advance: boolean };
  readonly shown: { body: Body; blueprint: Grown; phase: number; x: number; busy?: boolean }[];
  show(genomes: Genome[], gap?: number, across?: number): string[][];
  frame(dt: number): void;
  /** Called in place of the pictures of the page, once per image. */
  draw?: (dt: number) => void;
}

const BANK = bank.genomes as unknown as Record<Plan, Genome[]>;
const ASIDE = 'chiendent-selection';
const FAMILIES: [Plan, string][] = [['wilted', 'Flétri'], ['beet', 'Betterave'], ['spider', 'Mygale'], ['thistle', 'Chardon']];
const DESERTS = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'];
const TITLES: Record<Section, string> = { anatomy: 'Anatomie', morphology: 'Morphologie', gait: 'Démarche', physics: 'Physique', appearance: 'Apparence', behavior: 'Comportement', gear: 'Accessoires' };
const MODES: [Mode, string][] = [['idle', 'Repos'], ['walk', 'Marche'], ['chase', 'Poursuite'], ['roar', 'Menace'], ['attack', 'Attaque']];
const SIDES: [Side, string][] = [['front', 'De face'], ['flank', 'De flanc'], ['back', 'De dos']];
const LEVELS = ['Proche', 'Moyen', 'Lointain'];
/** From where one creature is looked at when the desk opens, m from the point between it and Pete. */
const VIEW = new THREE.Vector3(4, 1, 5.4);
/** Several creatures to compare: m between two of them, and how many in a row. */
const GALLERY = { gap: 2.7, across: 6 };
/** The genes that are a choice in a list: what the list is of. */
const LISTS: Record<string, string> = { palette: 'Variété' };

type Child = Node | string | null | undefined | false;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag), { class: name, ...rest } = props;
  if (name) node.className = name;
  Object.assign(node, rest);
  node.append(...children.filter((child): child is Node | string => !!child));
  return node;
}
const button = (label: string, act: () => void, name = '') => el('button', { type: 'button', textContent: label, class: name, onclick: act });
/** The names a whole gene gives to its values, when its description lists exactly as many: « What : this, that, … ». */
const choices = (gene: Gene, name = ''): { what: string; names: string[] } | null => {
  if (name === 'dust') return { what: 'Poussière', names: DESERTS };
  const [head, tail] = gene.about.includes(' : ') ? gene.about.split(' : ') : ['', gene.about];
  const names = tail.split(',').map((name) => name.trim());
  return gene.whole && names.length === gene.max - gene.min + 1 && names.length > 1 ? { what: head, names } : null;
};
const paletteOf = (genome: Genome) => choices(SPECIES[genome.plan].schema.appearance.palette)?.names[genome.appearance.palette] ?? `palette ${genome.appearance.palette}`;

/**
 * The desk of the laboratory: one creature to turn around, change gene by gene, watch walk, knock down, and compare with
 * others. Everything here only runs on this page: the game never loads it.
 */
export async function open(bench: Bench): Promise<void> {
  const { scene, renderer, state } = bench, canvas = renderer.domElement, panel = document.querySelector<HTMLElement>('#panel')!;
  const trial = await Trial.open();
  scene.add(trial.group);
  const grid = new THREE.GridHelper(80, 80, 0x8c7350, 0xb39a70);
  grid.position.y = 0.002;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.45;
  scene.add(grid);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 300);
  const orbit = new OrbitControls(camera, canvas);
  orbit.target.set(-0.8, 0.7, 0);
  /** A narrow window steps back, for the creature and Pete to fit side by side. */
  const back = () => { const area = free(); return Math.max(1, 1.25 / (area.width / area.height)); };
  let fresh = true; // nobody has chosen a view yet
  orbit.enableDamping = true;
  orbit.maxPolarAngle = Math.PI / 2 - 0.02;
  orbit.minDistance = 0.8;
  orbit.maxDistance = 60;

  let genome = born('wilted', 1), edited = false, gallery: Genome[] | null = null, overlay: Overlay | null = null, aiming = false, impact = 80, side: Side = 'front';
  const shows: Shows = { skeleton: false, colliders: false, joints: false, support: false };
  const lane = { length: 14, at: 0 };
  let tracking = false;
  const here = new THREE.Vector3(), seen = new THREE.Vector3(), shift = new THREE.Vector3();
  /** While it walks its lane: m its feet slid on the ground, m it walked, and where each foot was on the ground last. */
  const slide = { slid: 0, walked: 0, feet: [] as (THREE.Vector3 | null)[], turned: NaN, at: 0 };
  const foot = new THREE.Vector3();

  // --- What is on the bench -------------------------------------------------------------------------------------------------
  const subject = () => (gallery ? null : bench.shown[0] ?? null);
  function place(): void {
    trial.reset();
    trial.clean();
    overlay?.dispose();
    overlay = null;
    if (gallery) bench.show(gallery, GALLERY.gap, GALLERY.across);
    else {
      bench.show([genome], 1.6);
      overlay = new Overlay(bench.shown[0].body, bench.shown[0].blueprint);
      scene.add(overlay.group);
    }
    lane.at = 0;
    // The camera was following the one before, walking or thrown: it comes back with the new one, which stands at the start.
    if (!gallery) {
      here.set(bench.shown[0].body.root.position.x, 0, 0);
      if (tracking) {
        shift.subVectors(here, seen);
        orbit.target.add(shift);
        camera.position.add(shift);
      }
      seen.copy(here);
    }
    tracking = !gallery;
    slide.slid = slide.walked = 0;
    slide.feet = [];
    slide.turned = NaN;
    refresh();
  }
  /** Another creature on the bench. */
  function put(next: Genome, changed = false): void {
    const several = gallery !== null;
    // One written before there was anything to wear gets those genes, at nothing.
    genome = complete(copy(next), SPECIES[next.plan].schema);
    edited = changed;
    gallery = null;
    place();
    genes();
    // Whoever turned around the creature before keeps their view of the next one; coming from several, the view starts again.
    const target = new THREE.Vector3(-0.8, Math.max(0.45, bench.shown[0].blueprint.design.tall * 0.5), 0);
    if (several || fresh) camera.position.copy(target).addScaledVector(VIEW, back());
    else camera.position.add(shift.subVectors(target, orbit.target));
    orbit.target.copy(target);
    fresh = false;
  }
  function compare(list: Genome[]): void {
    gallery = list.map(copy);
    place();
    genes();
    // Everything in view, Pete included at the right end of the first row, from high enough for a row not to hide the next.
    const { gap } = GALLERY, rows = Math.ceil(list.length / GALLERY.across), columns = Math.min(GALLERY.across, list.length), area = free();
    const wide = (columns + 1) * gap, reach = ((rows - 1) * gap * 1.3) / 2 + 1.2, up = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), across = up * (area.width / area.height);
    // The nearest row is the widest and the lowest on the screen: it decides how far the camera steps back.
    const tilt = 0.62, away = Math.max(wide / 2 / across, (reach * Math.sin(tilt)) / up) + reach * Math.cos(tilt);
    orbit.target.set(-columns * gap / 2, 0.5, -(rows - 1) * gap * 0.65);
    camera.position.set(orbit.target.x, 0.5 + away * Math.sin(tilt), orbit.target.z + away * Math.cos(tilt));
  }

  // --- The panel --------------------------------------------------------------------------------------------------------------
  const group = (title: string, ...children: Child[]) => el('section', {}, el('h2', { textContent: title }), ...children);
  const row = (...children: Child[]) => el('div', { class: 'row' }, ...children);
  const pick = <T extends string | number>(list: [T, string][], now: () => T, choose: (value: T) => void) => {
    const buttons = list.map(([value, label]) => button(label, () => { choose(value); mark(); }));
    const mark = () => buttons.forEach((one, k) => one.classList.toggle('on', list[k][0] === now()));
    mark();
    return { node: el('div', { class: 'pick' }, ...buttons), mark };
  };
  const check = (label: string, now: () => boolean, set: (on: boolean) => void) => {
    const box = el('input', { type: 'checkbox', checked: now(), onchange: () => set(box.checked) });
    return el('label', { class: 'check' }, box, label);
  };
  const range = (label: string, min: number, max: number, step: number, now: () => number, set: (value: number) => void, tell = (value: number) => String(value)) => {
    const said = el('output', { textContent: tell(now()) });
    const input = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(now()), oninput: () => { set(Number(input.value)); said.textContent = tell(Number(input.value)); } });
    return el('label', { class: 'range' }, el('span', { textContent: label }), input, said);
  };

  const family = pick(FAMILIES, () => genome.plan, (plan) => put(born(plan, genome.seed)));
  const seed = el('input', { type: 'number', min: '0', step: '1', value: String(genome.seed), onchange: () => put(born(genome.plan, Number(seed.value) >>> 0)) });
  const banked = el('select', { onchange: () => { const [plan, k] = banked.value.split(':'); if (plan) put(BANK[plan as Plan][Number(k)]); } });
  // The choice made by eye: the seeds of the bank set aside stay in this browser until they are copied, as the file the
  // bank is built with (tools/chiendent/selection.json).
  const aside: Partial<Record<Plan, number[]>> = JSON.parse(localStorage.getItem(ASIDE) ?? '{}');
  const banks = () => !edited && (BANK[genome.plan] ?? []).some((one) => one.seed === genome.seed);
  const selection = () => `${JSON.stringify({ rejected: aside }, null, 2)}\n`;
  const keep = button('', () => {
    const seeds = (aside[genome.plan] ??= []), at = seeds.indexOf(genome.seed);
    if (at >= 0) seeds.splice(at, 1); else seeds.push(genome.seed);
    if (!seeds.length) delete aside[genome.plan];
    localStorage.setItem(ASIDE, JSON.stringify(aside));
    chosen();
  });
  const take = button('', () => { navigator.clipboard?.writeText(selection()).catch(() => window.prompt('Sélection', selection())) ?? window.prompt('Sélection', selection()); });
  function chosen(): void {
    const count = Object.values(aside).reduce((sum, seeds) => sum + (seeds?.length ?? 0), 0);
    keep.textContent = aside[genome.plan]?.includes(genome.seed) ? 'Reprendre dans la banque' : 'Écarter de la banque';
    keep.disabled = !banks();
    take.textContent = `Copier la sélection (${count})`;
    take.disabled = !count;
  }
  const world = el('input', { type: 'number', min: '0', step: '1', value: '1' });
  const desert = el('select', {}, ...DESERTS.map((name, k) => el('option', { value: String(k), textContent: name })));
  const creature = group('Créature',
    family.node,
    row(el('label', {}, 'Graine ', seed), button('Au hasard', () => put(born(genome.plan, Math.floor(Math.random() * 4294967296))))),
    row(el('label', {}, 'Banque ', banked)),
    row(keep, take),
    row(el('label', {}, 'Monde ', world), desert, button('Son peuple', () => compare(roster(Number(world.value) >>> 0, Number(desert.value)).genomes))),
    row(button('12 au hasard', () => compare(Array.from({ length: 12 }, () => born(genome.plan, Math.floor(Math.random() * 4294967296))))), button('Toute la banque', () => compare(BANK[genome.plan] ?? []))),
  );

  // One slider or list per gene, redrawn when the family changes; their values follow what the species corrects.
  const sliders = new Map<string, { input: HTMLInputElement | HTMLSelectElement; said?: HTMLOutputElement }>();
  const drawers = el('div', {});
  let growing = 0;
  function change(section: Section, name: string, value: number): void {
    const species = SPECIES[genome.plan];
    genome[section][name] = value;
    species.correlate(genome);
    repair(genome, species.schema);
    edited = true;
    // Growing takes longer than an image: once per image at most, whatever the slider sends.
    cancelAnimationFrame(growing);
    growing = requestAnimationFrame(() => { gallery = null; place(); follow(); });
  }
  /** These genes as the generator would have them: what the controls show once one of them was moved. */
  const tidy = (one: Genome): Genome => {
    const out = copy(one), species = SPECIES[out.plan];
    species.correlate(out);
    repair(out, species.schema);
    return out;
  };
  const tell = (gene: Gene, value: number) => (gene.whole ? String(value) : value.toFixed(gene.max - gene.min < 2 ? 3 : 2));
  function follow(): void {
    const { schema } = SPECIES[genome.plan];
    for (const section of SECTIONS) for (const [name, gene] of Object.entries(schema[section])) {
      const slider = sliders.get(`${section}.${name}`);
      if (!slider) continue;
      slider.input.value = String(genome[section][name]);
      if (slider.said) slider.said.textContent = tell(gene, genome[section][name]);
    }
  }
  function genes(): void {
    const { schema } = SPECIES[genome.plan], opened = new Set(Array.from(drawers.querySelectorAll('details')).filter((d) => d.open).map((d) => d.dataset.section));
    sliders.clear();
    drawers.replaceChildren(...SECTIONS.map((section) => {
      const lines = Object.entries(schema[section]).map(([name, gene]) => {
        const list = choices(gene, name);
        if (list) {
          const input = el('select', { onchange: () => change(section, name, Number(input.value)) }, ...list.names.map((label, k) => el('option', { value: String(gene.min + k), textContent: label.charAt(0).toUpperCase() + label.slice(1) })));
          sliders.set(`${section}.${name}`, { input });
          return el('label', { class: 'range', title: `${name} : ${gene.about}` }, el('span', { textContent: list.what || LISTS[name] || name }), input);
        }
        const said = el('output', {});
        const input = el('input', { type: 'range', min: String(gene.min), max: String(gene.max), step: gene.whole ? '1' : String((gene.max - gene.min) / 200), oninput: () => { change(section, name, Number(input.value)); said.textContent = tell(gene, Number(input.value)); } });
        sliders.set(`${section}.${name}`, { input, said });
        return el('label', { class: 'range', title: `${name} : ${gene.about}` }, el('span', { textContent: gene.about }), input, said);
      });
      const drawer = el('details', { open: opened.size ? opened.has(section) : section === 'morphology' }, el('summary', { textContent: `${TITLES[section]} (${lines.length})` }), ...lines);
      drawer.dataset.section = section;
      return drawer;
    }));
    banked.replaceChildren(el('option', { value: '', textContent: '—' }), ...FAMILIES.flatMap(([plan, label]) => (BANK[plan] ?? []).map((one, k) => el('option', { value: `${plan}:${k}`, textContent: `${label} ${k + 1} · ${paletteOf(one)}` }))));
    follow();
    family.mark();
    seed.value = String(genome.seed);
  }

  const modes = pick(MODES, () => state.mode, (mode) => { state.mode = mode; });
  const play = button('Pause', () => { state.playing = !state.playing; play.textContent = state.playing ? 'Pause' : 'Lecture'; });
  const animation = group('Animation',
    modes.node,
    row(play, button('Image suivante', () => { state.playing = false; play.textContent = 'Lecture'; advance(1 / 60); }), check('Avance', () => state.advance, (on) => { state.advance = on; lane.at = 0; })),
    range('Vitesse du temps', 0.05, 2, 0.05, () => state.speed, (value) => { state.speed = value; }, (value) => `× ${value.toFixed(2)}`),
    range('Allure (m/s)', 0, 12, 0.1, () => state.pace, (value) => { state.pace = value; }, (value) => (value ? value.toFixed(1) : 'auto')),
  );

  const display = group('Affichage',
    el('div', { class: 'checks' },
      check('Squelette', () => shows.skeleton, (on) => { shows.skeleton = on; }),
      check('Pièces physiques', () => shows.colliders, (on) => { shows.colliders = on; }),
      check('Articulations', () => shows.joints, (on) => { shows.joints = on; }),
      check('Appuis', () => shows.support, (on) => { shows.support = on; }),
      check('Pose de repos', () => state.rest, (on) => { state.rest = on; }),
      check('Silhouette', () => state.silhouette, (on) => { state.silhouette = on; }),
      check('Fil de fer', () => state.wire, (on) => { state.wire = on; }),
      check('Pete', () => bench.figure.root.visible, (on) => { bench.figure.root.visible = on; }),
    ),
    pick(LEVELS.map((label, k): [number, string] => [k, label]), () => state.level, (level) => { state.level = level; }).node,
  );

  /** Back on its feet at once, even while the time is stopped. */
  function stand(): void {
    trial.reset();
    const one = subject();
    if (one) one.busy = false;
    bench.frame(0);
  }
  const aim = button('Tirer (cliquer la cible)', () => { aiming = !aiming; aim.classList.toggle('on', aiming); canvas.style.cursor = aiming ? 'crosshair' : ''; });
  const trials = group('Essais',
    range('Vitesse du choc', 5, 300, 5, () => impact, (value) => { impact = value; }, (value) => `${value} km/h`),
    pick(SIDES, () => side, (value) => { side = value; }).node,
    // A trial starts from a creature on its feet: one still down from the trial before is stood up first.
    row(button('Choc', () => { stand(); const one = subject(); if (one) { one.busy = true; trial.crash(one, impact, side); } }), button('Chute', () => { stand(); const one = subject(); if (one) { one.busy = true; trial.fall(one); } }), aim),
    row(button('Relever', stand), button('Nettoyer le sol', () => trial.clean())),
  );

  const facts = el('dl', {}), flaws = el('ul', { class: 'flaws' });
  const measures = group('Mesures', facts, flaws);
  const text = el('textarea', { rows: 6, spellcheck: false });
  const said = el('output', { class: 'said' });
  const papers = group('Génome',
    text,
    row(
      button('Copier', () => { void navigator.clipboard.writeText(text.value).then(() => { said.textContent = 'Copié'; }, () => { said.textContent = 'Copie refusée par le navigateur'; }); }),
      button('Télécharger', () => {
        const link = el('a', { href: URL.createObjectURL(new Blob([text.value], { type: 'application/json' })), download: `${genome.plan}-${genome.seed}.json` });
        link.click();
        URL.revokeObjectURL(link.href);
      }),
      button('Importer', () => {
        try {
          const read = decode(text.value), wrong = unfit(read);
          if (wrong.length) { said.textContent = `Refusé : ${wrong[0]}`; return; }
          put(read, true);
          said.textContent = 'Importé';
        } catch (error) { said.textContent = error instanceof Error ? error.message : String(error); }
      }),
    ),
    said,
  );
  panel.replaceChildren(el('header', {}, el('h1', { textContent: 'Labo des créatures' }), el('a', { href: './', textContent: 'Retour au jeu' })), creature, el('section', {}, el('h2', { textContent: 'Gènes' }), drawers, row(button('Revenir à la graine', () => put(born(genome.plan, genome.seed))))), animation, display, trials, measures, papers);

  /** What can be measured of what is on the bench. */
  function refresh(): void {
    const one = subject(), fact = (name: string, value: string) => [el('dt', { textContent: name }), el('dd', { textContent: value })];
    if (!one) {
      facts.replaceChildren(...fact('Comparaison', `${bench.shown.length} créatures`), ...fact('Choisir', 'cliquer une créature'));
      flaws.replaceChildren();
      text.value = '';
      return;
    }
    const { blueprint } = one, { design } = blueprint, breed = breedOf(blueprint), count = (geometry: THREE.BufferGeometry) => Math.round(geometry.index!.count / 3);
    const outcome = trial.outcome;
    facts.replaceChildren(
      ...fact('Famille', `${SPECIES[genome.plan].name} · ${paletteOf(genome)}${edited ? ' · modifié' : ''}`),
      ...fact('Triangles', `${count(blueprint.near)} · ${count(blueprint.mid)} · ${count(blueprint.far)}`),
      ...fact('Sommets', String(blueprint.near.attributes.position.count)),
      ...fact('Os · pièces · pattes', `${design.bones.length} · ${design.parts.length} · ${design.legs.length}`),
      ...fact('Taille (m)', `${design.tall.toFixed(2)} haut · ${(design.wide * 2).toFixed(2)} large · ${(design.long * 2).toFixed(2)} long`),
      ...fact('Masse', `${design.mass.toFixed(0)} kg`),
      ...fact('Foulée', `${design.stride.walk.toFixed(2)} m en marche · ${design.stride.chase.toFixed(2)} m en course`),
      ...fact('Allure', `${genome.behavior.pace.toFixed(1)} m/s · ${genome.behavior.rush.toFixed(1)} m/s`),
      ...(slide.walked > 1 ? design.roll
        ? fact('Roulement qui glisse', `${((slide.slid / slide.walked) * 100).toFixed(1)} cm par mètre`)
        : fact('Pieds qui glissent', `${((slide.slid / slide.walked / design.legs.length) * 100).toFixed(1)} cm par mètre et par patte`) : []),
      ...fact('Balles · fauchée dès', `${breed.hits} · ${Math.round(breed.sturdy * 3.6)} km/h`),
      ...(outcome ? [
        ...fact(outcome.trial, outcome.struck ? `touché : ${outcome.struck}` : 'en approche'),
        ...(outcome.pieces ? fact('Corps articulé', `${outcome.pieces} pièces · ${outcome.joints} articulations${outcome.shed ? ` · ${outcome.shed} ${outcome.shed > 1 ? 'objets détachés' : 'objet détaché'}` : ''}`) : []),
        ...(outcome.pieces ? fact('Projeté', `${outcome.far.toFixed(1)} m · ${outcome.high.toFixed(1)} m de haut`) : []),
        ...(outcome.pieces ? fact('Immobile', outcome.rest === null ? 'pas encore' : `après ${outcome.rest.toFixed(1)} s`) : []),
      ] : []),
    );
    chosen();
    const wrong = unfit(genome);
    flaws.replaceChildren(...wrong.map((flaw) => el('li', { textContent: flaw })));
    if (document.activeElement !== text) text.value = encode(genome);
  }

  // --- Clicks on the bench ------------------------------------------------------------------------------------------------
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), down = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', (event) => { down.x = event.clientX; down.y = event.clientY; });
  canvas.addEventListener('pointerup', (event) => {
    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) return; // the camera was turned
    const area = free();
    pointer.set(((event.clientX - area.x) / area.width) * 2 - 1, -((event.clientY - area.top) / area.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    if (gallery) {
      // The one whose sphere the click goes through first.
      let best = -1, near = Infinity;
      bench.shown.forEach((one, k) => {
        const sphere = one.blueprint.sphere.clone();
        sphere.center.add(one.body.root.position);
        const at = ray.ray.intersectSphere(sphere, new THREE.Vector3());
        if (at && at.distanceTo(ray.ray.origin) < near) { near = at.distanceTo(ray.ray.origin); best = k; }
      });
      if (best >= 0) put(gallery[best]);
      return;
    }
    const one = subject();
    if (!aiming || !one || trial.down) return;
    // Its skin where its bones hold it now, not where it was when it was grown.
    const skin = state.level === 0 ? one.body.near : one.body.mid;
    skin.computeBoundingSphere();
    const hit = ray.intersectObject(skin, false)[0];
    if (!hit) return;
    one.busy = true;
    trial.shot(one, hit.point, ray.ray.direction.clone());
    aim.click();
  });

  // --- Each image ------------------------------------------------------------------------------------------------------------
  /** The part of the window the panel leaves free, in CSS pixels: `top` from the top, as the pointer counts. */
  function free(): { x: number; top: number; width: number; height: number } {
    const box = panel.getBoundingClientRect(), wide = innerWidth, tall = innerHeight;
    if (box.width >= wide - 1) return { x: 0, top: 0, width: wide, height: Math.max(1, box.top) }; // the panel is under the bench
    return { x: 0, top: 0, width: Math.max(1, box.left), height: tall };
  }
  function advance(dt: number): void {
    const one = subject();
    if (one && !one.busy && state.advance && (state.mode === 'walk' || state.mode === 'chase')) {
      // It really covers the ground it walks on, down a lane and back to its start: a foot that slides shows at once.
      const pace = state.pace || (state.mode === 'walk' ? genome.behavior.pace : genome.behavior.rush), turned = lane.at + pace * dt >= lane.length;
      lane.at = (lane.at + pace * dt) % lane.length;
      one.body.root.position.z = lane.at - lane.length / 2;
      bench.frame(dt);
      // A foot that is on the ground on two images in a row should not have moved in between.
      const { design } = one.blueprint, { bones } = one.body.skeleton;
      one.body.root.updateMatrixWorld(true);
      design.legs.forEach((leg, k) => {
        foot.subVectors(leg.end, design.bones[leg.lower].at).applyMatrix4(bones[leg.lower].matrixWorld);
        const last = slide.feet[k], down = foot.y < leg.end.y + GROUNDED;
        if (down && last && !turned) slide.slid += Math.hypot(foot.x - last.x, foot.z - last.z);
        slide.feet[k] = down ? (last ?? new THREE.Vector3()).copy(foot) : null;
      });
      // What rolls has no foot to watch: the ground under it should not move either. Where it touches goes back by the
      // radius it has at that angle for each radian it turns, and forward by what it covers. A hop is not a slide.
      if (design.roll) {
        const cage = bones[design.roll.bone], hub = foot.setFromMatrixPosition(cage.matrixWorld), angle = 2 * Math.atan2(cage.quaternion.x, cage.quaternion.w);
        if (!turned && Number.isFinite(slide.turned)) {
          const spun = Math.atan2(Math.sin(angle - slide.turned), Math.cos(angle - slide.turned)), { lift } = design.roll;
          const turn = (angle - spun / 2) / (2 * Math.PI), f = (turn - Math.floor(turn)) * lift.length, i = Math.floor(f) % lift.length;
          slide.slid += Math.abs(hub.z - slide.at - spun * (lift[i] + (lift[(i + 1) % lift.length] - lift[i]) * (f - Math.floor(f))));
        }
        slide.turned = angle;
        slide.at = hub.z;
      }
      if (!turned) slide.walked += pace * dt;
      trial.step(dt);
      return;
    }
    if (one && !one.busy) one.body.root.position.z = 0;
    slide.feet.length = 0;
    slide.turned = NaN;
    bench.frame(dt);
    trial.step(dt);
    if (one && one.busy && !trial.busy) one.busy = false;
  }
  let shownOutcome = '';
  bench.draw = (dt) => {
    if (state.playing) advance(dt * state.speed);
    const one = subject();
    if (one && overlay) overlay.update(shows);
    // The camera goes with the creature, walking down its lane or thrown, by exactly what it moved: whoever turned or
    // moved the view keeps it.
    if (one) {
      const thrown = trial.at, root = one.body.root.position;
      if (thrown) here.set(thrown.x, Math.max(0, thrown.y - one.blueprint.design.heart.y), thrown.z);
      else here.set(root.x, 0, root.z);
      if (tracking) {
        shift.subVectors(here, seen);
        orbit.target.add(shift);
        camera.position.add(shift);
      }
      seen.copy(here);
      tracking = true;
    } else tracking = false;
    orbit.update();
    // The floor, its squares and the light go where the view goes, by whole squares: a body thrown far never leaves them.
    const floor = { x: Math.round(orbit.target.x), z: Math.round(orbit.target.z) };
    for (const one of [bench.ground, grid]) one.position.set(floor.x, one.position.y, floor.z);
    bench.sun.position.set(floor.x + 3, 6, floor.z + 5);
    bench.sun.target.position.set(floor.x, 0, floor.z);
    bench.sun.target.updateMatrixWorld();
    const area = free(), y = innerHeight - area.top - area.height;
    camera.aspect = area.width / area.height;
    camera.updateProjectionMatrix();
    renderer.setViewport(area.x, y, area.width, area.height);
    renderer.setScissor(area.x, y, area.width, area.height);
    renderer.render(scene, camera);
    // The measures of a trial move while it lasts.
    const now = (trial.outcome ? `${trial.outcome.struck}${trial.outcome.far.toFixed(1)}${trial.outcome.rest}` : '') + Math.floor(slide.walked);
    if (now !== shownOutcome) { shownOutcome = now; refresh(); }
  };

  // From the address: ?plan=beet&seed=17, ?bank=spider:4 (as the list of the panel counts them), or a row with &seeds=1,2,3.
  const query = new URLSearchParams(location.search), asked = query.get('plan') as Plan | null, from = query.get('bank')?.split(':');
  if (from && BANK[from[0] as Plan]?.[Number(from[1]) - 1]) put(BANK[from[0] as Plan][Number(from[1]) - 1]);
  else if (query.has('seeds')) compare((query.get('seeds') ?? '').split(',').map((one) => born(asked && SPECIES[asked] ? asked : 'wilted', Number(one) >>> 0)));
  else put(born(asked && SPECIES[asked] ? asked : 'wilted', Number(query.get('seed') ?? 1) >>> 0));
  Object.assign(window, { desk: { trial, put, compare, subject, stand, tidy, shows, camera, orbit, slide, advance, area: free, get genome() { return genome; }, get edited() { return edited; }, get gallery() { return gallery; } } });
}
