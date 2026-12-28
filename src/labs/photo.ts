import * as THREE from 'three';
import { look } from '../look';
import { keepPicture } from '../photo';
import type { Orbit } from './orbit';
import type { Stage } from './stage';
import type { Panel } from './ui';
import './photo.css';

/**
 * One position, as tools/gallery-shots.json writes them: what the photo mode exports can be pasted there, and the other way round.
 * `focal` in mm of a 24 × 36 held upright: 24 mm are always the height of the picture. `roll` in degrees, clockwise.
 */
export interface Shot {
  id: string;
  title: string;
  /** Address of the lab where it was taken. */
  lab: string;
  camera: { at: [number, number, number]; to: [number, number, number]; focal: number; roll: number; ev: number; above?: boolean };
  hour: number;
}

const FOCAL = { from: 18, to: 200, usual: 20.8 }; // mm: the usual one has the 60 degrees of the game
const SPEED = { slow: 1.2, usual: 6, fast: 26 }; // m/s near the ground, more from above
const FLOOR = 0.15, REACH = 10; // m: over the ground; from the eye to the point an address looks at
const DRAG = 0.0035, STICK = 1.7, TAP = 6; // rad per pixel at the usual focal, rad/s, px
const PAUSE = 2600; // ms on each position when they follow one another
const MOVES: Record<string, [number, number, number]> = { KeyW: [1, 0, 0], ArrowUp: [1, 0, 0], KeyS: [-1, 0, 0], ArrowDown: [-1, 0, 0], KeyD: [0, 1, 0], ArrowRight: [0, 1, 0], KeyA: [0, -1, 0], ArrowLeft: [0, -1, 0], KeyE: [0, 0, 1], PageUp: [0, 0, 1], KeyQ: [0, 0, -1], PageDown: [0, 0, -1] };
const PACES = { fast: ['ShiftLeft', 'ShiftRight'], slow: ['AltLeft'] };
const { clamp, degToRad, radToDeg } = THREE.MathUtils;
const fovOf = (focal: number) => radToDeg(2 * Math.atan(12 / focal)), focalOf = (fov: number) => 12 / Math.tan(degToRad(fov / 2));
const round = (n: number, digits = 3) => Number(n.toFixed(digits));
const slug = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';
const wait = (ms: number) => new Promise((next) => setTimeout(next, ms));

export interface PhotoMode {
  readonly isOpen: boolean;
  open(): void;
  close(): void;
  /** Goes to a position, opening the mode if needed. */
  go(shot: Pick<Shot, 'camera'> & Partial<Shot>): void;
  here(title?: string): Shot;
  /** The picture alone, `width` pixels along its longest side (0: as the screen). */
  capture(width?: number): Promise<Blob>;
}

/**
 * Group « Photo » of the panel of any lab: `photoMode(panel, stage)` after its own groups. `place` tells apart the places of a same
 * lab, which do not share their positions. It draws nothing better than the game: same shade, same haze, same detail.
 */
export function photoMode(panel: Panel, stage: Stage, place = ''): PhotoMode {
  const { camera, orbit, renderer, scene, fog, daylight, controls, ground } = stage, canvas = renderer.domElement;
  const lab = location.search.slice(1).split(/[&=]/).find((key) => key && document.body.classList.contains(key)) ?? 'lab', KEY = `jpl-photo:${lab}${place && `:${place}`}`;
  const eye = new THREE.Vector3(), way = new THREE.Vector3(), turn = new THREE.Euler(0, 0, 0, 'YXZ'), keys = new Set<string>(), fingers = new Map<number, { x: number; y: number }>();
  let yaw = 0, pitch = 0, roll = 0, focal = FOCAL.usual, ev = 0, hour = 12, above = false, isOpen = false, last = 0, travelled = 0, tour = 0;

  // --- What it looks like ---------------------------------------------------------------------------------------------
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, id: string, into: HTMLElement = document.body) => { const one = document.createElement(tag); one.id = id; into.append(one); return one; };
  const view = make('div', 'photo-view'), grid = make('div', 'photo-grid'), bar = make('div', 'photo-bar'), said = make('div', 'photo-said');
  view.hidden = grid.hidden = bar.hidden = said.hidden = true;
  said.role = 'status';
  bar.role = 'group';
  bar.ariaLabel = 'Mode photo';
  const press = (label: string, key: string, run: () => void) => { const one = document.createElement('button'), cap = document.createElement('kbd'); one.type = 'button'; cap.textContent = key; one.append(label, cap); one.addEventListener('click', () => { one.blur(); run(); }); bar.append(one); return one; };
  const shutter = press('Capturer', 'Entrée', () => void take());
  press('Masquer l’interface', 'H', () => bare(true));
  press('Quitter', 'Échap', () => close());
  let quiet = 0;
  const say = (text: string) => { said.textContent = text; said.hidden = false; clearTimeout(quiet); quiet = window.setTimeout(() => { said.hidden = true; }, 2600); };
  const bare = (yes: boolean) => { document.body.classList.toggle('photo-bare', yes); if (yes) (document.activeElement as HTMLElement | null)?.blur(); };

  panel.group('Photo', false);
  const group = panel.body.lastElementChild as HTMLDetailsElement, start = panel.button('Ouvrir le mode photo', () => open());
  const tools = document.createElement('div');
  tools.hidden = true;
  tools.id = 'photo-tools';
  const slide = (label: string, min: number, max: number, step: number, unit: string, change: (value: number) => void) => panel.slide({ key: '', label, min, max, step, value: min, unit, change });
  const dials = {
    focal: slide('Focale', FOCAL.from, FOCAL.to, 1, 'mm', (value) => { focal = value; }),
    roll: slide('Inclinaison', -45, 45, 1, '°', (value) => { roll = value; }),
    ev: slide('Exposition', -2, 2, 0.1, 'EV', (value) => { ev = value; }),
    hour: slide('Heure de la photo', 0, 23.95, 0.05, 'h', (value) => { hour = daylight.hour = value; }),
  };
  const write = () => { dials.focal.set(focal); dials.roll.set(roll); dials.ev.set(ev); dials.hour.set(hour); };
  panel.toggle('', 'Figer la scène', true, (on) => freeze(on));
  panel.toggle('', 'Grille des tiers', false, (on) => { grid.hidden = !on; });
  let size = '0';
  panel.choice({ key: '', label: 'Taille de la capture', value: size, options: [['0', 'Écran'], ['3840', '4K'], ['7680', '8K']], change: (value) => { size = value; } });
  panel.button('Revenir au départ', () => { if (before) from(before); });

  const form = document.createElement('form'), name = document.createElement('input'), save = document.createElement('button'), list = document.createElement('ul');
  Object.assign(name, { type: 'text', maxLength: 60, autocomplete: 'off', ariaLabel: 'Nom de la position', placeholder: 'Nom de la position' });
  save.textContent = 'Garder';
  form.append(name, save);
  list.id = 'photo-list';
  panel.put(form);
  panel.put(list);
  const follow = panel.button('Enchaîner', () => void replay(false)), series = panel.button('Tout capturer', () => void replay(true)), copy = panel.button('Copier la liste', () => {
    navigator.clipboard.writeText(JSON.stringify(shots, null, 2)).then(() => say(`${shots.length} position${shots.length > 1 ? 's' : ''} dans le presse-papiers`), () => say('Le presse-papiers est refusé par le navigateur'));
  });
  panel.button('Coller une liste', () => {
    navigator.clipboard.readText().then((text) => {
      let read: unknown = null;
      try { read = JSON.parse(text); } catch { /* said below */ }
      const good = (Array.isArray(read) ? read : [read]).filter(isShot);
      if (!good.length) return say('Pas de position dans le presse-papiers');
      for (const one of good) { const k = shots.findIndex(({ id }) => id === one.id); if (k < 0) shots.push(one); else shots[k] = one; }
      keepList();
      say(`${good.length} position${good.length > 1 ? 's' : ''} ajoutée${good.length > 1 ? 's' : ''}`);
    }, () => say('Le presse-papiers est refusé par le navigateur'));
  });
  panel.keys([['Z Q S D', 'Avancer, glisser'], ['A E', 'Descendre, monter'], ['Maj Alt', 'Vite, lentement'], ['Molette', 'Focale'], ['P', 'Ouvrir, quitter']]);
  // Everything after the first button is only there while the mode is open.
  const body = start.parentElement!;
  while (start.nextSibling) tools.append(start.nextSibling);
  body.append(tools);

  // --- Positions ------------------------------------------------------------------------------------------------------
  let shots: Shot[] = [];
  try { const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); if (Array.isArray(kept)) shots = kept.filter(isShot); } catch { /* a list one cannot read is an empty one */ }
  const keepList = () => { try { localStorage.setItem(KEY, JSON.stringify(shots)); } catch { say('Position non gardée : la mémoire du navigateur est pleine'); } draw(); };
  const draw = () => {
    list.replaceChildren(...shots.map((shot) => {
      const row = document.createElement('li'), to = document.createElement('button'), gone = document.createElement('button');
      to.type = gone.type = 'button';
      to.textContent = shot.title;
      gone.textContent = '×';
      gone.ariaLabel = `Supprimer « ${shot.title} »`;
      to.addEventListener('click', () => { tour++; go(shot); });
      gone.addEventListener('click', () => { shots = shots.filter((one) => one !== shot); keepList(); });
      row.append(to, gone);
      return row;
    }));
    follow.disabled = shots.length < 2;
    series.disabled = copy.disabled = !shots.length;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = name.value.trim() || `Position ${shots.length + 1}`, one = here(title);
    for (let n = 2, id = one.id; shots.some((other) => other.id === one.id); n++) one.id = `${id}-${n}`;
    shots.push(one);
    name.value = '';
    name.blur();
    keepList();
  });
  const here = (title = 'Position'): Shot => {
    const query = new URLSearchParams(location.search), to = eye.clone().addScaledVector(facing(), REACH);
    for (const key of ['shots', 'bare', 'hour']) query.delete(key);
    return { id: slug(title), title, lab: query.toString().replace(/=(?=&|$)/g, ''), camera: { at: eye.toArray().map((n) => round(n)) as [number, number, number], to: to.toArray().map((n) => round(n)) as [number, number, number], focal: round(focal, 1), roll, ev, ...(above && { above }) }, hour: round(hour, 2) };
  };
  const go: PhotoMode['go'] = (shot) => {
    if (!isOpen) open();
    const { at, to, focal: mm = FOCAL.usual, roll: tilt = 0, ev: light = 0, above: high = false } = shot.camera;
    eye.set(...at);
    way.set(...to).sub(eye).normalize();
    [yaw, pitch, focal, roll, ev, above] = [Math.atan2(way.x, way.z), Math.asin(clamp(way.y, -1, 1)), mm, tilt, light, high];
    if (shot.hour !== undefined) hour = daylight.hour = shot.hour;
    write();
  };
  const replay = async (pictures: boolean) => {
    const own = ++tour;
    if (!pictures) bare(true);
    for (const shot of [...shots]) {
      go(shot);
      await wait(pictures ? 900 : PAUSE); // the ground and the details of the place get finer
      if (own !== tour || !isOpen) return;
      if (pictures) await take(shot.id);
    }
    if (!pictures) bare(false);
  };

  // --- The camera -----------------------------------------------------------------------------------------------------
  const facing = () => way.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const high = () => Math.max(0, eye.y - ground.height(eye.x, eye.z));
  const move = (ahead: number, aside: number, rise: number, length: number) => {
    const reach = length * clamp(high() / 12, 1, 25), flat = Math.cos(pitch);
    eye.x += reach * (ahead * Math.sin(yaw) * flat - aside * Math.cos(yaw));
    eye.z += reach * (ahead * Math.cos(yaw) * flat + aside * Math.sin(yaw));
    eye.y = Math.max(eye.y + reach * (rise + ahead * Math.sin(pitch)), ground.height(eye.x, eye.z) + FLOOR);
  };
  const swing = (right: number, down: number) => { const share = FOCAL.usual / focal; yaw -= right * share; pitch = clamp(pitch - down * share, -1.55, 1.55); };
  const zoom = (factor: number) => { focal = clamp(focal * factor, FOCAL.from, FOCAL.to); dials.focal.set(Math.round(focal)); };
  const put = () => {
    camera.position.copy(eye);
    camera.quaternion.setFromEuler(turn.set(pitch, yaw + Math.PI, degToRad(-roll)));
    camera.fov = fovOf(focal);
    camera.near = Math.max(0.1, high() * 0.02);
    camera.far = Math.max(before?.far ?? 0, 9000);
    camera.updateProjectionMatrix();
  };
  /** In the place of the orbit, before the parts of the lab: they choose their details for this eye. */
  const fly = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), { pad } = controls;
    last = now;
    if (pad.menu.back) { queueMicrotask(close); return; }
    if (pad.menu.confirm) void take();
    if (pad.pressed.has('Y')) bare(!document.body.classList.contains('photo-bare'));
    const push = [-pad.stick.y, pad.stick.x, pad.throttle - pad.brake], on = (codes: string[]) => codes.some((code) => keys.has(code));
    for (const key of keys) MOVES[key]?.forEach((share, k) => { push[k] += share; });
    if (push.some((share) => share)) move(push[0], push[1], push[2], dt * (on(PACES.fast) || pad.held.has('LB') ? SPEED.fast : on(PACES.slow) ? SPEED.slow : SPEED.usual));
    if (pad.look.x || pad.look.y) swing(pad.look.x * STICK * dt, pad.look.y * STICK * dt);
    const lens = Number(pad.held.has('Right')) - Number(pad.held.has('Left'));
    if (lens) zoom(Math.exp(lens * dt));
    // The hour of the panel, or of the lab, was touched meanwhile: it is the one to give back.
    if (Math.abs(daylight.hour - hour) > 0.01) { hour = daylight.hour; if (before) before.hour = hour; dials.hour.set(hour); }
    // Shade and details lie where the player would be, just before the eye: farther only from above.
    orbit.distance = high() + 5;
    orbit.target.copy(eye).addScaledVector(facing(), 5 + 1.5 * Math.max(0, high() - 1.6));
    put();
  };
  const late = { update: () => { if (isOpen) put(); } }; // some labs hold the camera after the orbit

  // --- Light: what the picture receives, times 2 per step ---------------------------------------------------------------
  // The grade reads the night in the exposure (src/grade.ts): brighter by day, it would turn the colours to moonlight. Then, and
  // for a darker night, the picture is lit once drawn, as one does with a photograph: what was already white has no more to give.
  const LINEAR = 'http://www.w3.org/2000/svg', svg = document.createElementNS(LINEAR, 'svg'), matrix = document.createElementNS(LINEAR, 'feColorMatrix'), filter = document.createElementNS(LINEAR, 'filter');
  filter.id = 'photo-gain';
  filter.setAttribute('color-interpolation-filters', 'linearRGB');
  svg.setAttribute('style', 'position: absolute; width: 0; height: 0');
  filter.append(matrix);
  svg.append(filter);
  document.body.append(svg);
  let base = 1, gain = 1, shown = 1;
  const expose = () => {
    base = renderer.toneMappingExposure;
    const true_ = (base <= look.grade.exposure + 0.001 && ev <= 0) || (base >= look.grade.night - 0.001 && ev >= 0);
    if (true_) renderer.toneMappingExposure = base * 2 ** ev;
    gain = true_ ? 1 : 2 ** ev;
    if (gain === shown) return;
    shown = gain;
    matrix.setAttribute('values', `${gain} 0 0 0 0 0 ${gain} 0 0 0 0 0 ${gain} 0 0 0 0 0 1 0`);
    canvas.style.filter = gain === 1 ? '' : 'url(#photo-gain)';
  };

  // --- Opening and closing --------------------------------------------------------------------------------------------
  interface Before { eye: THREE.Vector3; yaw: number; pitch: number; fov: number; near: number; far: number; hour: number; clock: number; mode: Stage['mode']; enabled: boolean; follow: boolean; target: THREE.Vector3; distance: number; orbitYaw: number; orbitPitch: number; pace: { ms: number; fps: number }; hooks: [THREE.Scene['onBeforeRender'], THREE.Scene['onAfterRender']] }
  let before: Before | null = null, frozen = true;
  const from = (one: Before) => { eye.copy(one.eye); [yaw, pitch, roll, focal, ev, hour] = [one.yaw, one.pitch, 0, clamp(focalOf(one.fov), FOCAL.from, FOCAL.to), 0, one.hour]; daylight.hour = hour; above = one.mode === 'orbit'; write(); };

  /** The stage goes on drawing, but its time stands still: it is given twice the same instant. */
  const freeze = (on: boolean) => {
    frozen = on;
    if (!isOpen) return;
    stage.audio.hush(on);
    if (!on) { stage.run(); return; }
    let image: ((now: number) => void) | null = null, instant = 0;
    const loop = renderer.setAnimationLoop;
    renderer.setAnimationLoop = ((callback: (now: number) => void) => { image = callback; }) as typeof loop;
    try { stage.run(); } finally { renderer.setAnimationLoop = loop; }
    // Not quite the same one: a speed is a distance over a time, and nothing divided by nothing goes far.
    loop.call(renderer, () => image!(instant += 0.001));
  };

  const open = () => {
    if (isOpen || stage.paused) return;
    const at = camera.getWorldDirection(new THREE.Vector3());
    before = {
      eye: camera.position.clone(), yaw: Math.atan2(at.x, at.z), pitch: Math.asin(clamp(at.y, -1, 1)), fov: camera.fov, near: camera.near, far: camera.far, hour: daylight.hour, clock: stage.clock, mode: stage.mode, enabled: controls.enabled, follow: stage.follow.enabled,
      target: orbit.target.clone(), distance: orbit.distance, orbitYaw: orbit.yaw, orbitPitch: orbit.pitch, pace: { ...stage.pace }, hooks: [scene.onBeforeRender, scene.onAfterRender],
    };
    isOpen = true;
    last = performance.now();
    controls.release([]);
    stage.setMode('orbit');
    orbit.enabled = false;
    orbit.update = fly;
    stage.clock = 0;
    stage.add(late);
    from(before);
    scene.onBeforeRender = (...all) => {
      before?.hooks[0].apply(scene, all);
      // The haze of the game: seen from above, a lab pushes it back, which nobody on foot ever gets.
      if (!above) { fog.far = ground.viewDistance; fog.near = ground.haze; }
      expose();
    };
    scene.onAfterRender = (...all) => { renderer.toneMappingExposure = base; before?.hooks[1].apply(scene, all); };
    document.body.classList.add('photo');
    view.hidden = bar.hidden = tools.hidden = false;
    start.hidden = true;
    group.open = true;
    group.scrollIntoView({ block: 'start' });
    freeze(frozen);
  };

  const close = () => {
    if (!isOpen || !before) return;
    const { hooks, target, mode } = before;
    tour++;
    isOpen = false;
    keys.clear();
    fingers.clear();
    delete (orbit as Partial<Pick<Orbit, 'update'>>).update; // that of its class again
    stage.remove(late);
    [scene.onBeforeRender, scene.onAfterRender] = hooks;
    canvas.style.filter = '';
    shown = 1;
    Object.assign(camera, { fov: before.fov, near: before.near, far: before.far });
    camera.updateProjectionMatrix();
    daylight.hour = before.hour;
    stage.clock = before.clock;
    orbit.look(target.x, target.z, before.distance, before.orbitYaw, before.orbitPitch, target.y);
    stage.setMode(mode);
    if (mode === 'orbit') orbit.enabled = true;
    stage.follow.enabled = before.follow;
    controls.release([]);
    controls.enabled = before.enabled;
    stage.audio.hush(false);
    Object.assign(stage.pace, before.pace);
    stage.run();
    bare(false);
    document.body.classList.remove('photo');
    view.hidden = bar.hidden = tools.hidden = true;
    start.hidden = false;
    before = null;
  };

  // --- The picture ----------------------------------------------------------------------------------------------------
  /** Drawn piece by piece, each the size of the screen: the card needs no more memory than usual, and nothing has to be put back. */
  const capture = async (width = 0): Promise<Blob> => {
    const w = canvas.width, h = canvas.height, scale = width ? width / Math.max(w, h) : 1, W = Math.round(w * scale), H = Math.round(h * scale), sheet = new OffscreenCanvas(W, H), ink = sheet.getContext('2d', { willReadFrequently: ev !== 0 });
    if (!ink) throw new Error('Image trop grande pour cet appareil');
    await new Promise<void>((done, fail) => {
      // Once the image of the screen is complete: its light, its haze, its details.
      const part = { update() {
        stage.remove(part);
        queueMicrotask(() => {
          const { aspect } = camera, { autoUpdate } = renderer.shadowMap;
          try {
            for (let y = 0; y < H; y += h) for (let x = 0; x < W; x += w) {
              camera.setViewOffset(W, H, x, y, w, h);
              stage.spray.aim(camera, H);
              renderer.render(scene, camera);
              renderer.shadowMap.autoUpdate = false; // the same for every piece
              ink.drawImage(canvas, x, y);
              if (gain !== 1) develop(ink, x, y, Math.min(w, W - x), Math.min(h, H - y), gain);
            }
            done();
          } catch (error) { fail(error as Error); } finally {
            renderer.shadowMap.autoUpdate = autoUpdate;
            camera.clearViewOffset();
            camera.aspect = aspect;
            camera.updateProjectionMatrix();
            stage.spray.aim(camera, h);
            renderer.render(scene, camera);
          }
        });
      } };
      stage.add(part);
    });
    return sheet.convertToBlob({ type: 'image/png' });
  };
  let busy = false;
  const take = async (as = '') => {
    if (busy) return;
    busy = shutter.disabled = true;
    try {
      const blob = await capture(Number(size)), stamp = new Date().toISOString().slice(0, 19).replace(/\D/g, '');
      if (await keepPicture(blob, `jpl-${lab}${place && `-${place}`}-${as || stamp}.png`, document.body.classList.contains('touch'))) say('Photo enregistrée');
    } catch (error) { console.error(error); say('Photo impossible à cette taille'); }
    busy = shutter.disabled = false;
  };

  // --- Hands ----------------------------------------------------------------------------------------------------------
  const typing = (e: Event) => e.target instanceof HTMLInputElement && e.target.type === 'text';
  addEventListener('keydown', (e) => {
    if (typing(e) || e.ctrlKey || e.metaKey) return;
    if (!isOpen) { if (e.code === 'KeyP' && !e.repeat) open(); return; }
    if (/^F\d+$/.test(e.key) || e.code === 'Tab') return;
    const own = e.target instanceof HTMLElement && !!e.target.closest('#panel, #photo-bar');
    if (own && /^(Arrow|Page|Enter|Space|Home|End)/.test(e.code)) return; // the control in focus keeps the keys it lives by
    e.stopImmediatePropagation();
    if (e.code in MOVES || PACES.fast.includes(e.code) || PACES.slow.includes(e.code)) { e.preventDefault(); keys.add(e.code); return; }
    if (e.repeat) return;
    if (e.code === 'Escape' && document.body.classList.contains('photo-bare')) { tour++; bare(false); } else if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); close(); } else if (e.code === 'KeyH') bare(!document.body.classList.contains('photo-bare')); else if (e.code === 'Enter') void take();
  }, true);
  addEventListener('keyup', (e) => { keys.delete(e.code); }, true);
  addEventListener('blur', () => { keys.clear(); fingers.clear(); });
  view.addEventListener('contextmenu', (e) => e.preventDefault());
  view.addEventListener('pointerdown', (e) => {
    (document.activeElement as HTMLElement | null)?.blur();
    view.setPointerCapture(e.pointerId);
    if (!fingers.size) travelled = 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  view.addEventListener('pointermove', (e) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const dx = e.clientX - finger.x, dy = e.clientY - finger.y, other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], spread = other ? Math.hypot(finger.x - other.x, finger.y - other.y) : 0;
    finger.x = e.clientX; finger.y = e.clientY;
    travelled += Math.abs(dx) + Math.abs(dy);
    // One finger looks around, two carry the camera; closer together or apart, they send it back or forward.
    if (other) move((Math.hypot(finger.x - other.x, finger.y - other.y) - spread) * 3, -dx, dy, 0.012); else if (e.pointerType === 'mouse' && e.buttons & 6) move(0, -dx, dy, 0.02); else swing(-dx * DRAG, -dy * DRAG);
  });
  view.addEventListener('pointerup', (e) => { if (fingers.delete(e.pointerId) && !fingers.size && travelled < TAP) bare(false); });
  view.addEventListener('pointercancel', (e) => fingers.delete(e.pointerId));
  view.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY, -200, 200) * 0.001)); }, { passive: false });
  // The rest of the panel still changes the place under this eye. What chooses another view gives the camera back first.
  const leaves = (e: Event) => {
    const one = e.target as HTMLElement;
    if (!isOpen || group.contains(one)) return;
    if (e.type === 'click' ? one instanceof HTMLButtonElement && one.id !== 'panel-fold' : one instanceof HTMLInputElement && /^lab-(mode|view|at|step|piece)$/.test(one.name)) close();
  };
  for (const type of ['click', 'change']) panel.root.addEventListener(type, leaves, true);

  draw();
  const mode: PhotoMode = { get isOpen() { return isOpen; }, open, close, go, here, capture };
  Object.assign(window, { __photo: mode });
  return mode;
}

/** The light of a drawn picture times `gain`, as the filter of the screen does it. */
function develop(ink: OffscreenCanvasRenderingContext2D, x: number, y: number, w: number, h: number, gain: number): void {
  const table = new Uint8ClampedArray(256).map((_, n) => { const s = n / 255, light = gain * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4); return 255 * (light <= 0.0031308 ? light * 12.92 : 1.055 * Math.min(1, light) ** (1 / 2.4) - 0.055); });
  const image = ink.getImageData(x, y, w, h), { data } = image;
  for (let k = 0; k < data.length; k += 4) { data[k] = table[data[k]]; data[k + 1] = table[data[k + 1]]; data[k + 2] = table[data[k + 2]]; }
  ink.putImageData(image, x, y);
}

function isShot(one: unknown): one is Shot {
  const { id, title, camera } = (one ?? {}) as Partial<Shot>, three = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  return typeof id === 'string' && typeof title === 'string' && !!camera && three(camera.at) && three(camera.to);
}
