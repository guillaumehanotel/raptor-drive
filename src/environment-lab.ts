/**
 * The environment lab (`?environment-lab`): the real game, with a panel to look at the desert as a painter does.
 * Any place, hour and weather; a free camera and saved views; every value of the look, changed while the game runs;
 * what the ground shader knows of a point; what is being drawn; two looks compared at a key press; the values written out.
 * Loaded only when asked for: the game does not carry it.
 */
import * as THREE from 'three';
import library from '../tools/reference-scenes.json';
import { LAB_VIEW } from './ground';
import { look, lookName, LOOKS, lookState, MOOD_COLORS, setLook, type Look } from './look';

const DESERTS = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'];
const WEATHERS = ['sand-front', 'blown-sand', 'crest-dust', 'dust-devil', 'giant-whirl', 'desert-rain', 'hailstorm', 'dry-lightning', 'electric-storm', 'ash-cloud', 'eclipse', 'flash-flood'];
const FLAGS = ['no-clouds', 'no-cumulus', 'no-cloud-shade', 'no-ranges', 'no-grade', 'no-creep', 'plain-sand', 'no-skyline', 'no-shadows', 'no-props', 'no-sites', 'no-vehicle', 'no-zombies', 'no-events', 'no-spray', 'no-tracks', 'no-mirrors', 'flat', 'single-ground', 'full-detail'];
FLAGS.push('no-cover', 'no-surface', 'no-wind', 'no-plumes', 'no-night-sky', 'no-mist', 'no-character-light');
const VIEWS = ['Image', 'Couleur du sol', 'Normales', 'Ombres du relief', 'Matières', 'Brume', 'Crêtes et creux', 'Contamination'];
/** least, most, step of each kind of value, by its name. */
const RANGES: Record<string, [number, number, number]> = {
  at: [-20, 90, 1], sun: [0, 6, 0.05], bounce: [0, 2, 0.01], cirrus: [0, 2, 0.01], day: [0, 3, 0.01], night: [0, 4, 0.01], ground: [0, 1, 0.01],
  clear: [0, 1, 0.01], dust: [0, 1, 0.01], reach: [0.05, 1, 0.01], lift: [0, 1, 0.01], depth: [5, 200, 1], blue: [0, 1, 0.01],
  film: [0, 1, 0.01], exposure: [0.3, 3, 0.01], gain: [0.3, 3, 0.01], contrast: [0.5, 2, 0.01], saturation: [0, 2, 0.01], keep: [0, 1, 0.01],
  cumulus: [0, 1, 0.01], shade: [0, 1, 0.01], ranges: [0, 1, 0.01],
};
/** A pair of values under one name: what each is called, and its least, most and step. */
const PAIRS: Record<string, [string, [number, number, number]][]> = {
  ranges: [['hauteur', [0, 0.1, 0.001]], ['sommets plats', [0, 1, 0.01]]],
};
const LABELS: Record<string, string> = {
  moods: 'Ciel et lumière selon la hauteur du soleil', airs: 'Air de chaque désert', ambient: 'Ombre', fog: 'Brume', sky: 'Ciel', grade: 'Étalonnage', sand: 'Sable', relief: 'pentes telles quelles', moon: 'lune', dim: 'couleur des ombres, la nuit',
  sun: 'soleil', bounce: 'rebond du sol', zenith: 'zénith', middle: 'ciel moyen', haze: 'horizon', light: 'lumière', near: 'sous le soleil', far: 'à l’opposé', ember: 'bande côté soleil',
  belt: 'bande opposée', cloudNear: 'nuages côté soleil', cloudFar: 'nuages opposés', cirrus: 'cirrus', tint: 'teinte', day: 'jour', low: 'soleil à l’horizon', night: 'nuit', ground: 'couleur du lieu',
  clear: 'milieu dégagé', dust: 'poussière proche', reach: 'portée de la poussière', lift: 'relief hors brume', depth: 'épaisseur (m)', blue: 'lointains bleus',
  film: 'nouvelle courbe', exposure: 'exposition', gain: 'gain', contrast: 'contraste', saturation: 'saturation', keep: 'teintes vives', shadows: 'tons sombres', lights: 'tons clairs', at: 'hauteur (°)',
  cumulus: 'cumulus', shade: 'ombre des nuages', ranges: 'chaînes lointaines',
};
const STYLE = `
#environment-lab { position: fixed; top: 0; right: 0; bottom: 0; width: 340px; z-index: 50; overflow-y: auto; padding: 10px 12px 40px; background: rgb(18 20 24 / 0.9); color: #e8e2d6; font: 12px/1.35 system-ui, sans-serif; }
#environment-lab > a { display: inline-block; padding: 6px 0; color: #e0a458; }
#environment-lab.folded { display: none; }
#environment-lab h2 { margin: 14px 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #e0a458; }
#environment-lab label, #environment-lab .row { display: flex; align-items: center; gap: 6px; margin: 3px 0; }
#environment-lab label > span:first-child { flex: 0 0 118px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#environment-lab input[type=range] { flex: 1; min-width: 0; }
#environment-lab input[type=color] { width: 34px; height: 20px; padding: 0; border: 0; background: none; }
#environment-lab output { flex: 0 0 40px; text-align: right; font-variant-numeric: tabular-nums; }
#environment-lab select, #environment-lab button, #environment-lab input[type=text] { font: inherit; color: inherit; background: #2a2e36; border: 1px solid #444b57; border-radius: 4px; padding: 3px 6px; }
#environment-lab button { cursor: pointer; }
#environment-lab details { margin: 4px 0; padding-left: 8px; border-left: 2px solid #3a404b; }
#environment-lab summary { cursor: pointer; margin-left: -8px; }
#environment-lab pre { white-space: pre-wrap; margin: 4px 0; font: 11px/1.4 ui-monospace, monospace; }
#environment-lab textarea { width: 100%; height: 90px; font: 11px ui-monospace, monospace; color: inherit; background: #101216; border: 1px solid #444b57; }
#environment-lab .checks { display: grid; grid-template-columns: 1fr 1fr; }
#environment-lab .checks label { flex-direction: row-reverse; justify-content: flex-end; }
#environment-lab .checks label > span:first-child { flex: 1; }
body.lab-bare > :not(#scene):not(#environment-lab) { visibility: hidden !important; }
`;

/** What the lab uses of the game. */
interface Game {
  camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; scene: THREE.Scene;
  terrain: { generator: { is(seed: number, gen: number): boolean; biomesAt(x: number, z: number): ArrayLike<number>; seed: number; gen: number }; change(seed: number, gen: number): void; height(x: number, z: number): number; ready(distance?: number): Promise<void> };
  vehicle: { body: THREE.Object3D; chassis: { setTranslation(p: object, wake: boolean): void; setRotation(q: object, wake: boolean): void; setLinvel(v: object, wake: boolean): void; setAngvel(v: object, wake: boolean): void }; reset(): void; drawnHeading: number };
  daylight: { hour: number }; events: { force(type: string): unknown; clear(): void }; menu: { play(): void; update(x: number, z: number, hour: number, dt: number): void; started: boolean };
  controls: { paused: boolean }; zombies: { group: THREE.Object3D }; props: { reset(): void }; leftovers?: { clear(): void }; resolution: { scale: number };
}
interface Saved { seed: number; gen: number; x: number; y: number; z: number; yaw: number; pitch: number; hour: number }

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const hex = (value: number) => '#' + value.toString(16).padStart(6, '0');

export function open(game: Game): (dt: number) => void {
  document.head.append(el('style', { textContent: STYLE }));
  const panel = el('aside', { id: 'environment-lab' });
  panel.append(el('a', { href: './', textContent: 'Quitter le laboratoire' }));
  document.body.append(panel);
  const section = (title: string) => { panel.append(el('h2', { textContent: title })); return panel; };
  const row = (...children: (Node | string)[]) => panel.appendChild(el('div', { className: 'row' }, ...children));
  const changed = () => { lookState.revision++; };

  // The place, the hour, the weather.
  const state = { hour: game.daylight.hour, frozen: true, free: false, yaw: 0, pitch: 0, speed: 30, hideVehicle: false, hideCreatures: true, gen: game.terrain.generator.gen };
  const eye = new THREE.Vector3(), keys = new Set<string>();
  const go = async (seed: number, gen: number, x: number, z: number, heading: number) => {
    const { terrain, vehicle } = game;
    if (!terrain.generator.is(seed, gen)) { terrain.change(seed, gen); game.props.reset(); game.leftovers?.clear(); }
    state.gen = gen;
    const move = () => {
      const a = heading * Math.PI / 180;
      vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true);
      vehicle.chassis.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, true);
      vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
      vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
    };
    move();
    const hold = setInterval(move, 50);
    await terrain.ready(1200);
    clearInterval(hold);
    move();
    vehicle.reset();
  };
  section('Lieu');
  const places = el('select');
  places.append(el('option', { value: '', textContent: 'Aller à…' }), ...Object.entries(library.places).map(([name, place]) => el('option', { value: name, textContent: `${place.desert} · ${name}` })));
  places.onchange = () => {
    const place = library.places[places.value as keyof typeof library.places];
    if (!place) return;
    const gen = game.terrain.generator.gen;
    const view = gen >= 5 && 'gen5' in place ? { ...place, ...place.gen5 } : place;
    setFree(false);
    void go(place.seed, gen, view.x, view.z, view.heading);
  };
  row(places);
  const hourOut = el('output'), hourIn = el('input', { type: 'range', min: '0', max: '23.95', step: '0.05', value: String(state.hour) });
  const frozen = el('input', { type: 'checkbox', checked: true });
  hourIn.oninput = () => { state.hour = Number(hourIn.value); game.daylight.hour = state.hour; };
  frozen.onchange = () => { state.frozen = frozen.checked; state.hour = game.daylight.hour; };
  panel.append(el('label', {}, el('span', { textContent: 'Heure' }), hourIn, hourOut), el('label', {}, el('span', { textContent: 'Heure figée' }), frozen));
  const weather = el('select');
  weather.append(el('option', { value: '', textContent: 'Météo…' }), ...WEATHERS.map((type) => el('option', { value: type, textContent: type })));
  weather.onchange = () => { if (weather.value) game.events.force(weather.value); weather.value = ''; };
  row(weather, el('button', { textContent: 'Ciel calme', onclick: () => game.events.clear() }));

  // What is looked at, and from where.
  section('Vue');
  const setFree = (on: boolean) => {
    state.free = on;
    game.controls.paused = on;
    freeBox.checked = on;
    if (!on) return;
    eye.copy(game.camera.position);
    const facing = game.camera.getWorldDirection(new THREE.Vector3());
    state.yaw = Math.atan2(facing.x, facing.z);
    state.pitch = Math.asin(THREE.MathUtils.clamp(facing.y, -1, 1));
  };
  const freeBox = el('input', { type: 'checkbox', onchange: () => setFree(freeBox.checked) });
  panel.append(el('label', { title: 'ZQSD ou WASD : avancer · A/E ou espace/ctrl : descendre, monter · glisser : regarder · molette : vitesse' }, el('span', { textContent: 'Caméra libre' }), freeBox));
  const check = (label: string, initial: boolean, set: (on: boolean) => void) => {
    const box = el('input', { type: 'checkbox', checked: initial, onchange: () => set(box.checked) });
    set(initial);
    return el('label', {}, el('span', { textContent: label }), box);
  };
  const hides = el('div', { className: 'checks' });
  hides.append(
    check('Sans interface', true, (on) => document.body.classList.toggle('lab-bare', on)),
    check('Sans véhicule', false, (on) => { state.hideVehicle = on; }),
    check('Sans créatures', true, (on) => { state.hideCreatures = on; }),
  );
  panel.append(hides);
  const view = el('select');
  view.append(...VIEWS.map((name, i) => el('option', { value: String(i), textContent: name })));
  view.onchange = () => { LAB_VIEW.uView.value = Number(view.value); };
  panel.append(el('label', {}, el('span', { textContent: 'Donnée du sol' }), view));
  const KEY = 'raptor-drive:lab-views', saved: (Saved | null)[] = JSON.parse(localStorage.getItem(KEY) ?? '[]');
  const slots = row();
  const drawSlots = () => {
    slots.replaceChildren(el('span', { textContent: 'Vues' }));
    for (let n = 0; n < 5; n++) {
      const view = saved[n];
      slots.append(el('button', {
        textContent: view ? String(n + 1) : `+${n + 1}`, title: view ? 'Clic : y retourner · Maj + clic : remplacer par la vue actuelle' : 'Enregistrer la vue actuelle',
        onclick: (event) => {
          if (view && !(event as MouseEvent).shiftKey) {
            void go(view.seed, view.gen, view.x, view.z, 0).then(() => { setFree(true); eye.set(view.x, view.y, view.z); state.yaw = view.yaw; state.pitch = view.pitch; });
            state.hour = game.daylight.hour = view.hour;
            return;
          }
          const facing = game.camera.getWorldDirection(new THREE.Vector3()), { x, y, z } = game.camera.position;
          saved[n] = { seed: game.terrain.generator.seed, gen: game.terrain.generator.gen, x, y, z, yaw: Math.atan2(facing.x, facing.z), pitch: Math.asin(facing.y), hour: game.daylight.hour };
          localStorage.setItem(KEY, JSON.stringify(saved));
          drawSlots();
        },
      }));
    }
  };
  drawSlots();

  // Whole families of things taken out: decided before the shaders are compiled, so the page loads again.
  section('Effets');
  const address = new URL(location.href), flags = new Set((address.searchParams.get('render') ?? '').split(',').filter(Boolean));
  const effects = el('div', { className: 'checks' });
  for (const flag of FLAGS) effects.append(check(flag, flags.has(flag), (on) => { if (on) flags.add(flag); else flags.delete(flag); }));
  panel.append(effects);
  row(el('button', {
    textContent: 'Recharger avec ces réglages',
    onclick: () => {
      if (flags.size) address.searchParams.set('render', [...flags].join(','));
      else address.searchParams.delete('render');
      location.href = address.href.replace(/%2C/g, ',');
    },
  }));

  // Two looks, one key.
  section('Style');
  const preset = el('select'), other = el('select');
  for (const select of [preset, other]) select.append(...Object.keys(LOOKS).map((name) => el('option', { value: name, textContent: name })));
  preset.value = lookName;
  preset.onchange = () => { setLook(LOOKS[preset.value]); draw(); };
  panel.append(el('label', {}, el('span', { textContent: 'Style' }), preset), el('label', { title: 'Maintenir C pour voir l’autre style' }, el('span', { textContent: 'Comparer (C)' }), other));
  let mine: Look | null = null;
  const compare = (on: boolean) => {
    if (on === !!mine) return;
    if (on) { mine = JSON.parse(JSON.stringify(look)) as Look; setLook(LOOKS[other.value]); } else { setLook(mine!); mine = null; }
  };
  const text = el('textarea', { spellcheck: false });
  /** As it is written in look.ts: colours in hexadecimal. */
  const written = () => JSON.stringify(look, (key, value) => (MOOD_COLORS as readonly string[]).includes(key) ? `0x${(value as number).toString(16).padStart(6, '0')}` : value, 1).replace(/"(0x[0-9a-f]{6})"/g, '$1');
  row(
    el('button', { textContent: 'Écrire les valeurs', onclick: () => { text.value = written(); void navigator.clipboard?.writeText(text.value).catch(() => {}); } }),
    el('button', { textContent: 'Lire les valeurs', onclick: () => { try { setLook(Function(`"use strict"; return (${text.value});`)() as Look); draw(); } catch { text.value = 'Illisible : ' + text.value; } } }),
  );
  panel.append(text);

  // Every value of the look.
  const values = el('div');
  panel.append(values);
  const number = (holder: Record<string, number>, key: string, label: string, [least, most, step]: [number, number, number]) => {
    const out = el('output', { textContent: String(holder[key]) }), input = el('input', { type: 'range', min: String(least), max: String(most), step: String(step), value: String(holder[key]) });
    input.oninput = () => { holder[key] = Number(input.value); out.textContent = input.value; changed(); };
    return el('label', {}, el('span', { textContent: label }), input, out);
  };
  const build = (node: unknown, into: HTMLElement) => {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const label = LABELS[key] ?? key;
      if (typeof value === 'number' && (MOOD_COLORS as readonly string[]).includes(key)) {
        const input = el('input', { type: 'color', value: hex(value) });
        input.oninput = () => { (node as Record<string, number>)[key] = parseInt(input.value.slice(1), 16); changed(); };
        into.append(el('label', {}, el('span', { textContent: label }), input));
      } else if (typeof value === 'number') into.append(number(node as Record<string, number>, key, label, RANGES[key] ?? [0, 2, 0.01]));
      else if (Array.isArray(value) && value.length === 3 && typeof value[0] === 'number') {
        const tint = value as unknown as Record<string, number>;
        into.append(el('details', {}, el('summary', { textContent: label }), ...['rouge', 'vert', 'bleu'].map((name, i) => number(tint, String(i), name, [0, 2, 0.01]))));
      } else if (Array.isArray(value) && typeof value[0] === 'number') {
        const pair = value as unknown as Record<string, number>;
        into.append(el('details', {}, el('summary', { textContent: label }), ...value.map((_, i) => number(pair, String(i), PAIRS[key]?.[i]?.[0] ?? String(i), PAIRS[key]?.[i]?.[1] ?? [0, 2, 0.01]))));
      } else if (Array.isArray(value)) {
        const group = el('details', {}, el('summary', { textContent: label }));
        value.forEach((item: { at?: number }, i) => {
          const one = el('details', {}, el('summary', { textContent: item.at !== undefined ? `Soleil à ${item.at}°` : DESERTS[i] ?? String(i) }));
          build(item, one);
          group.append(one);
        });
        into.append(group);
      } else {
        const group = el('details', { open: key === 'grade' || key === 'fog' || key === 'ambient' }, el('summary', { textContent: label }));
        build(value, group);
        into.append(group);
      }
    }
  };
  const draw = () => { values.replaceChildren(); build(look, values); };
  draw();

  section('Rendu');
  const stats = panel.appendChild(el('pre'));
  let slow = 0, since = 0;

  // The free camera: keys to move, a drag to look around, the wheel for the speed.
  const typing = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName ?? '') && (document.activeElement as HTMLInputElement).type !== 'range' && (document.activeElement as HTMLInputElement).type !== 'checkbox';
  window.addEventListener('keydown', (event) => {
    if (typing()) return;
    if (event.code === 'Tab') { event.preventDefault(); panel.classList.toggle('folded'); return; }
    if (event.code === 'KeyC' && !event.repeat) compare(true);
    if (state.free) { keys.add(event.code); event.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('keyup', (event) => { keys.delete(event.code); if (event.code === 'KeyC') compare(false); }, true);
  const canvas = game.renderer.domElement;
  let dragging = false;
  canvas.addEventListener('pointerdown', () => { dragging = state.free; });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    state.yaw -= event.movementX * 0.0035;
    state.pitch = THREE.MathUtils.clamp(state.pitch - event.movementY * 0.0035, -1.5, 1.5);
  });
  canvas.addEventListener('wheel', (event) => { if (state.free) state.speed = THREE.MathUtils.clamp(state.speed * (event.deltaY < 0 ? 1.25 : 0.8), 2, 600); }, { passive: true });

  if (!game.menu.started) { game.menu.play(); game.menu.update(0, 0, game.daylight.hour, 10); }

  /** Once per image, after the game has placed its own camera. */
  return (dt: number) => {
    const { camera, vehicle, terrain } = game;
    // Held where it is, unless somebody else has just set another hour.
    if (state.frozen && Math.abs(game.daylight.hour - state.hour) < 0.01) game.daylight.hour = state.hour;
    else state.hour = game.daylight.hour;
    hourOut.textContent = `${Math.floor(state.hour)} h ${String(Math.floor((state.hour % 1) * 60)).padStart(2, '0')}`;
    if (document.activeElement !== hourIn) hourIn.value = String(state.hour);
    if (state.free) {
      const pace = state.speed * dt * (keys.has('ShiftLeft') ? 4 : 1), ahead = (keys.has('KeyW') || keys.has('KeyZ') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
      const aside = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') || keys.has('KeyQ') ? 1 : 0), rise = (keys.has('Space') || keys.has('KeyE') ? 1 : 0) - (keys.has('ControlLeft') || keys.has('KeyF') ? 1 : 0);
      const cos = Math.cos(state.pitch);
      eye.x += pace * (ahead * Math.sin(state.yaw) * cos - aside * Math.cos(state.yaw));
      eye.z += pace * (ahead * Math.cos(state.yaw) * cos + aside * Math.sin(state.yaw));
      eye.y = Math.max(terrain.height(eye.x, eye.z) + 0.4, eye.y + pace * (rise + ahead * Math.sin(state.pitch)));
      camera.position.copy(eye);
      camera.rotation.set(state.pitch, state.yaw + Math.PI, 0, 'YXZ');
      camera.updateMatrixWorld();
      // The desert is loaded around the vehicle: it follows from afar.
      const { x, z } = vehicle.body.position;
      if (Math.hypot(x - eye.x, z - eye.z) > 220) {
        vehicle.chassis.setTranslation({ x: eye.x, y: terrain.height(eye.x, eye.z) + 1.6, z: eye.z }, true);
        vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }
    }
    vehicle.body.visible = !state.hideVehicle;
    if (state.hideCreatures) game.zombies.group.visible = false;
    slow += (dt * 1000 - slow) * 0.05;
    if ((since += dt) < 0.5) return;
    since = 0;
    const { render, memory, programs } = game.renderer.info, shares = Array.from(terrain.generator.biomesAt(camera.position.x, camera.position.z));
    stats.textContent = [
      `${slow.toFixed(1)} ms · ${Math.round(1000 / Math.max(slow, 0.1))} images/s · résolution ${Math.round(game.resolution.scale * 100)} %`,
      `${render.calls} appels · ${Math.round(render.triangles / 1000)}k triangles · ${programs?.length ?? 0} shaders`,
      `${memory.geometries} géométries · ${memory.textures} textures · brume à ${Math.round((game.scene.fog as THREE.Fog).far)} m`,
      shares.map((share, n) => share > 0.02 ? `${DESERTS[n]} ${Math.round(share * 100)} %` : '').filter(Boolean).join(' · '),
      `x ${Math.round(camera.position.x)} · z ${Math.round(camera.position.z)} · ${Math.round(camera.position.y - terrain.height(camera.position.x, camera.position.z))} m du sol`,
    ].join('\n');
  };
}
