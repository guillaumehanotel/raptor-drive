import * as THREE from 'three';
import { floorGeometry, floorMaterial } from '../../architecture/ground';
import { Mood } from '../../architecture/material';
import { butte } from '../../features';
import { perlin } from '../../noise';
import { DRESSES, MATTERS, settle, TYPES, type Design, type Matter } from '../../typologies/design';
import { Forge } from '../../typologies/forge';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { Panel, asked, askedNumber, keep } from '../ui';
import { silhouette } from './shapes';
import { spot, Stand, TURN } from './stand';
import './studio.css';

/** What differs from one building of the row to the next: everything else stays equal, so that the eye compares one thing. */
const AXES = {
  plan: 'Propositions', state: 'Avant / après', type: 'Typologies', floors: 'Étages', width: 'Largeur', matter: 'Matière', dress: 'Palette', rich: 'Richesse', wear: 'Usure', corruption: 'Corruption', detail: 'Niveaux de détail', kept: 'Favoris',
} as const;
type Axis = keyof typeof AXES;
interface Wish { design: Design; far?: boolean; label: string }
interface Kept { design: Design; picture: string }

const SHELF = 'jpl-studio-kept', MOST = 24;
const shelf = { read(): Kept[] { try { return (JSON.parse(localStorage.getItem(SHELF) ?? '[]') as Kept[]).filter(({ design }) => design.type in TYPES).map(({ design, picture }) => ({ design: settle(design), picture })); } catch { return []; } }, write(list: Kept[]) { try { localStorage.setItem(SHELF, JSON.stringify(list.slice(0, MOST))); } catch { /* full or refused: they last as long as the page */ } } };
const same = (a: Design, b: Design): boolean => JSON.stringify(a) === JSON.stringify(b);
const percent = (v: number): string => `${Math.round(v * 100)} %`;

/** Behind the row, far enough to leave the silhouettes on the sky: hills of red rock. Across the street, behind it, m to the foot, height, seed. */
const HILLS = [[-150, -205, 78, 38, 3], [40, -330, 120, 46, 12], [190, -190, 70, 30, 27]] as const;
function hills(x: number, z: number): { rise: number; rock: number } {
  const u = x * Math.cos(TURN) - z * Math.sin(TURN), v = x * Math.sin(TURN) + z * Math.cos(TURN);
  if (v < -80) for (const [a, b, wide, high, seed] of HILLS) {
    const far = Math.hypot(u - a, (v - b) * 1.2); if (far > wide * 1.2) continue;
    const { rise, rock } = butte(wide * (1 + 0.16 * perlin((u + seed * 40) / 46, v / 46, seed)) + 7 * perlin((u + seed * 13) / 17, v / 17, seed + 1) - far, high, u + seed * 90, v, seed);
    if (rise > 0) return { rise: rise * high, rock };
  }
  return { rise: 0, rock: 0 };
}

export async function open(): Promise<void> {
  const mode = asked('mode', 'orbit') as Mode, hour = askedNumber('hour', 16), names = Object.keys(TYPES);
  let base = settle({
    type: asked('type', 'house'), seed: askedNumber('seed', 0), floors: Number(asked('floors', '')) || undefined, width: Number(asked('width', '')) || undefined, rich: askedNumber('rich', 0.75), matter: asked('matter', '') as Matter, dress: asked('dress', ''),
    wear: askedNumber('wear', 0.3), corruption: askedNumber('corruption', 0), alive: asked('alive', '1') === '1',
  });
  let axis = (asked('compare', 'plan') in AXES ? asked('compare', 'plan') : 'plan') as Axis, count = Math.min(5, Math.max(1, askedNumber('count', 3))), joined = asked('joined', '0') === '1', kept = shelf.read();

  const stage = await Stage.open({ land: { height: (x, z) => hills(x, z).rise, surface: (x, z) => ({ gravel: 0.4, heat: 0.4, rock: hills(x, z).rock }), tint: (x, z) => { const { rise } = hills(x, z); return rise > 0 ? [0.35, 0.13, 0.065, Math.min(1, rise / 12)] : null; }, biome: 1, sight: 900 }, hour, start: { x: spot(-5, 9).x, z: spot(-5, 9).z, heading: TURN + Math.PI * 0.72 }, mode, shade: 48 });
  const air = new Mood().set({ uGrime: 0.2, uSandy: 0.15, uMoss: 0.2 }), forge = new Forge(), stands: Stand[] = [], smooth = THREE.MathUtils.smoothstep;
  shadeGround(stage.ground, air);
  stage.add(liveMood(stage, air));
  const LONG = 46, street = new THREE.Mesh(floorGeometry({ x0: -LONG, x1: LONG, z0: -1.4, z1: 13, step: 0.5, height: () => 0.02, lay: (x, z) => [1 - Math.max(smooth(Math.abs(x), LONG - 7, LONG - 0.5), smooth(z, 10, 12.6)), 0.25 * (1 - smooth(z, 0, 1.2)), 0.14 + 0.5 * smooth(z, 8, 13), 0] }), floorMaterial(air));
  street.receiveShadow = true;
  street.rotation.y = TURN;
  stage.scene.add(street);

  // --- The row ------------------------------------------------------------------------------------------------------
  const wishes = (): Wish[] => {
    const own = TYPES[base.type], spread = ([low, high]: readonly [number, number], n = count) => Array.from({ length: n }, (_, k) => (n > 1 ? low + ((high - low) * k) / (n - 1) : (low + high) / 2)), vary = <K extends keyof Design>(key: K, values: readonly Design[K][], name: (v: Design[K]) => string): Wish[] => values.map((v) => ({ design: settle({ ...base, [key]: v }), label: name(v) }));
    switch (axis) {
      case 'plan': return Array.from({ length: count }, (_, k) => { const seed = base.seed + k; return { design: settle({ ...base, seed }), label: `${own.plans[seed % own.plans.length]}, ${seed}` }; });
      case 'state': return [{ design: settle({ ...base, alive: false, corruption: 0.75 }), label: 'Tenu par le Porte-Greffe' }, { design: settle({ ...base, alive: false, corruption: 0 }), label: 'Abandonné' }, { design: settle({ ...base, alive: true, corruption: 0 }), label: 'Réhabilité' }];
      case 'type': { const from = names.indexOf(base.type); return Array.from({ length: Math.min(count, names.length) }, (_, k) => { const type = names[(from + k) % names.length]; return { design: settle({ type, seed: base.seed, rich: base.rich, wear: base.wear, corruption: base.corruption, alive: base.alive }), label: TYPES[type].name }; }); }
      case 'floors': return vary('floors', Array.from({ length: Math.min(5, own.floors[1] - own.floors[0] + 1) }, (_, k) => own.floors[0] + k), (v) => `${v} niveau${v > 1 ? 'x' : ''}`);
      case 'width': return vary('width', spread(own.width).map((v) => Math.round(v * 10) / 10), (v) => `${String(v).replace('.', ',')} m`);
      case 'matter': return vary('matter', own.matters.slice(0, 5), (v) => MATTERS[v]);
      case 'dress': return vary('dress', own.dresses.slice(0, 5), (v) => DRESSES[v].name);
      case 'rich': return vary('rich', spread([0, 1]), (v) => `Richesse ${percent(v)}`);
      case 'wear': return vary('wear', spread([0, 1]), (v) => `Usure ${percent(v)}`);
      case 'corruption': return vary('corruption', spread([0, 1]), (v) => `Corruption ${percent(v)}`);
      case 'detail': return [{ design: base, label: 'De près' }, { design: base, far: true, label: 'De loin' }];
      case 'kept': return kept.slice(0, 5).map(({ design }) => ({ design, label: TYPES[design.type].name }));
    }
  };
  let building = 0, timer: ReturnType<typeof setTimeout> | undefined, done: () => void = () => {}, ready: Promise<void> = Promise.resolve();
  const arrange = () => {
    const gap = joined ? 0.04 : 3.2, long = stands.reduce((sum, { design: { width } }) => sum + width + gap, -gap);
    let x = -long / 2;
    // The first one on the left of whoever looks at the fronts.
    for (const one of stands) { one.put(x + one.design.width / 2); x += one.design.width + gap; }
    // The truck waits past the last one, out of the picture.
    if (stage.mode === 'orbit') { const at = spot(long / 2 + 9, 5); stage.place(at.x, at.z, TURN + 1.2); }
    return long;
  };
  const build = async (): Promise<void> => {
    const own = ++building, list = wishes();
    forge.forget();
    if (!list.length) { stage.say('Aucun favori pour l’instant'); return; }
    while (stands.length > list.length) stands.pop()!.dispose();
    while (stands.length < list.length) { const one = new Stand(stage, forge); stands.push(one); document.body.append(tagOf(one)); }
    stands.forEach((one, k) => { one.label = list[k].label; one.tag.classList.add('busy'); });
    const built = await Promise.all(stands.map((one, k) => one.build(list[k].design, !!list[k].far).catch((error: Error) => { if (error.message !== 'abandonné') console.error(error); return false; })));
    if (own !== building || built.some((ok) => !ok)) return;
    arrange();
    await Promise.all(stands.map((one) => one.light()));
    if (own !== building) return;
    for (const one of stands) { one.tag.classList.remove('busy'); name(one); }
    facts.textContent = stands.map(({ label, model, ms }) => `${label} : ${Math.round(model!.triangles / 1000)} 000 triangles, ${(ms / 1000).toFixed(1).replace('.', ',')} s`).join('\n');
    if (shapes) drawShapes();
    done();
  };
  /** A slider that moves asks for one building, not for forty. */
  const soon = (wait = 160) => { clearTimeout(timer); ready = new Promise((r) => { done = r; }); timer = setTimeout(() => void build().catch(console.error), wait); };

  // --- What is written over them --------------------------------------------------------------------------------------
  const tagOf = (one: Stand): HTMLElement => {
    const { tag } = one, title = document.createElement('button'), star = document.createElement('button');
    tag.className = 'stand-tag';
    title.type = star.type = 'button';
    title.title = 'Repartir de celui-ci'; star.ariaLabel = 'Garder en favori'; star.textContent = '★';
    title.addEventListener('click', () => { take(one.design); });
    star.addEventListener('click', () => void toggle(one));
    tag.append(title, star);
    return tag;
  };
  const name = (one: Stand) => { const [title, star] = one.tag.children as unknown as HTMLButtonElement[]; title.textContent = one.label; star.ariaPressed = String(kept.some(({ design }) => same(design, one.design))); };
  const take = (design: Design) => { base = { ...design }; axis = 'plan'; axes.set('plan'); note(); knobs(); soon(0); };
  const over = new THREE.Vector3(), middle = spot(0, 0);
  let was: Mode | null = null;
  stage.add({ update(dt) {
    // From so far away the names would hide what they name.
    const afar = stage.camera.position.distanceTo(middle) > 42;
    if (was !== stage.mode) {
      // Whoever gets down, or takes the wheel, has the row in front of them.
      const long = stands.reduce((sum, { design: { width } }) => sum + width + 3.2, 0), park = stage.mode === 'drive' ? spot(-long / 2 - 9, 6.5) : spot(long / 2 + 5, 5), walk = spot(0, 9);
      if (was && stage.mode !== 'orbit') stage.place(park.x, park.z, stage.mode === 'drive' ? TURN + Math.PI / 2 : TURN + 1.2);
      if (stage.mode === 'walk') stage.putPete(walk.x, walk.z, TURN + Math.PI);
      was = stage.mode;
    }
    for (const one of stands) {
      one.update(dt);
      if (!one.model) continue;
      over.copy(spot(one.x, 0.6, one.size.max.y + 0.7)).project(stage.camera);
      const seen = over.z < 1 && Math.abs(over.x) < 1.1 && Math.abs(over.y) < 1.1 && stage.mode === 'orbit' && !afar;
      one.tag.hidden = !seen;
      if (seen) one.tag.style.transform = `translate(-50%, -50%) translate(${((over.x + 1) / 2) * innerWidth}px, ${Math.max(28, ((1 - over.y) / 2) * innerHeight)}px)`;
    }
  } });

  // --- Pictures -------------------------------------------------------------------------------------------------------
  /** The front of one of them, as whoever stops in the street sees it. */
  const snap = (one: Stand, w: number, h: number): Promise<HTMLCanvasElement> => new Promise((done) => {
    const part = { update() { stage.remove(part); queueMicrotask(() => {
      const { renderer, scene, camera } = stage, own = camera.clone(), page = renderer.domElement, out = document.createElement('canvas'), { size } = one, high = size.max.y, wide = Math.min(size.max.x - size.min.x, one.design.width + 2.5), scale = Math.max(w / page.width, h / page.height);
      own.fov = 34; own.aspect = page.width / page.height; own.updateProjectionMatrix();
      // The part of the page that is kept decides how far one stands back.
      const half = Math.tan((own.fov * Math.PI) / 360), away = Math.max((high + 1.4) / 2 / (half * (h / scale / page.height)), (wide + 1.6) / 2 / (half * own.aspect * (w / scale / page.width))) + 1.4;
      own.position.copy(spot(one.x - away * 0.26, away * 0.966, 1.9)); own.lookAt(spot(one.x, -0.4, high * 0.47));
      own.updateMatrixWorld();
      const others = stands.filter((s) => s !== one && !joined).map((s) => s.model!.group);
      for (const group of others) group.visible = false;
      renderer.render(scene, own);
      out.width = w; out.height = h;
      out.getContext('2d')!.drawImage(page, (page.width - w / scale) / 2, (page.height - h / scale) / 2, w / scale, h / scale, 0, 0, w, h);
      for (const group of others) group.visible = true;
      renderer.render(scene, camera);
      done(out);
    }); } };
    stage.add(part);
  });
  const toggle = async (one: Stand) => {
    const at = kept.findIndex(({ design }) => same(design, one.design));
    if (at >= 0) kept.splice(at, 1); else kept.unshift({ design: { ...one.design }, picture: (await snap(one, 232, 174)).toDataURL('image/jpeg', 0.75) });
    kept = kept.slice(0, MOST);
    shelf.write(kept);
    showKept();
    stands.forEach(name);
  };
  const save = (blob: Blob, file: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  /** All that stands in the row on one sheet: each front, its silhouette under it, its name. */
  const sheet = async (): Promise<HTMLCanvasElement> => {
    await ready;
    const W = 760, H = 640, S = 250, page = document.createElement('canvas'), ink = page.getContext('2d')!;
    page.width = stands.length * (W + 16) + 16; page.height = H + S + 84;
    ink.fillStyle = '#efe6d2'; ink.fillRect(0, 0, page.width, page.height);
    ink.textAlign = 'center';
    for (const [k, one] of stands.entries()) {
      const x = 16 + k * (W + 16), dark = silhouette(stage.renderer, one, 40), fit = Math.min(1, (W - 40) / dark.width, S / dark.height);
      ink.drawImage(await snap(one, W, H), x, 16);
      ink.drawImage(dark, x + (W - dark.width * fit) / 2, H + 16 + S - dark.height * fit, dark.width * fit, dark.height * fit);
      ink.fillStyle = '#1f1b1a'; ink.font = '600 30px Barlow, sans-serif';
      ink.fillText(axis === 'kept' || axis === 'type' ? one.title : `${TYPES[one.design.type].name} : ${one.label}`, x + W / 2, H + S + 60, W);
    }
    return page;
  };
  let shapes = asked('shapes', '0') === '1';
  const board = document.createElement('div');
  board.id = 'studio-shapes';
  board.hidden = !shapes;
  document.body.append(board);
  const drawShapes = () => { board.style.paddingLeft = innerWidth > 700 ? `${panel.root.getBoundingClientRect().right + 8}px` : ''; board.replaceChildren(...stands.map((one) => { const own = document.createElement('figure'), scale = Math.min(26, (innerWidth * 0.66) / stands.reduce((sum, s) => sum + s.size.max.x - s.size.min.x + 6, 0)); for (const s of [scale, scale / 3.2, scale / 8]) own.append(silhouette(stage.renderer, one, s * devicePixelRatio)); for (const c of own.children as unknown as HTMLCanvasElement[]) c.style.width = `${c.width / devicePixelRatio}px`; return own; })); };

  // --- The panel ------------------------------------------------------------------------------------------------------
  const panel = new Panel('Studio d’architecture');
  const note = () => { for (const [key, v] of Object.entries(base)) keep(key, typeof v === 'boolean' ? Number(v) : v); };
  const change = <K extends keyof Design>(key: K, v: Design[K], wait?: number) => { base = settle({ ...base, [key]: v }); if (axis === key || (axis === 'state' && key === 'alive')) { axis = 'plan'; axes.set('plan'); } soon(wait); };
  panel.group('Typologie');
  panel.choice({ key: 'type', label: 'Typologie', value: base.type, options: names.map((id) => [id, TYPES[id].name]), change: (type) => { base = settle({ type, seed: base.seed, rich: base.rich, wear: base.wear, corruption: base.corruption, alive: base.alive }); note(); knobs(); if (axis === 'kept') { axis = 'plan'; axes.set('plan'); } soon(0); if (stage.mode === 'orbit') void ready.then(() => frame()); } });
  panel.group('Comparer');
  const axes = panel.choice({ key: 'compare', label: 'Ce qui change', value: axis, options: Object.entries(AXES), change: (next) => { axis = next as Axis; soon(0); if (stage.mode === 'orbit') void ready.then(() => frame()); } });
  panel.slide({ key: 'count', label: 'Bâtiments', min: 1, max: 5, step: 1, value: count, change: (v) => { count = v; soon(); void ready.then(() => { if (stage.mode === 'orbit') frame(); }); } });
  panel.toggle('joined', 'Mitoyens', joined, (on) => { joined = on; soon(0); });
  panel.button('Autres propositions', () => { base = { ...base, seed: base.seed + (axis === 'plan' ? count : 1) }; keep('seed', base.seed); soon(0); });
  panel.group('Bâtiment');
  const forms = document.createElement('div');
  panel.put(forms);
  const knobs = () => {
    forms.replaceChildren();
    const inner = Object.create(panel) as Panel, own = TYPES[base.type];
    (inner as unknown as { into: HTMLElement }).into = forms;
    if (own.floors[1] > own.floors[0]) inner.slide({ key: 'floors', label: 'Niveaux', min: own.floors[0], max: own.floors[1], step: 1, value: base.floors, change: (v) => change('floors', v) });
    inner.slide({ key: 'width', label: 'Largeur', min: own.width[0], max: own.width[1], step: 0.2, value: base.width, unit: 'm', change: (v) => change('width', v) });
    inner.slide({ key: 'rich', label: 'Richesse de la façade', min: 0, max: 1, step: 0.05, value: base.rich, change: (v) => change('rich', v) });
    if (own.matters.length > 1) inner.choice({ key: 'matter', label: 'Matière', value: base.matter, options: own.matters.map((id) => [id, MATTERS[id]]), change: (v) => change('matter', v as Matter, 0) });
    inner.choice({ key: 'dress', label: 'Palette', value: base.dress, options: Object.entries(DRESSES).map(([id, { name: title }]) => [id, title]), change: (v) => change('dress', v, 0) });
    inner.slide({ key: 'wear', label: 'Usure', min: 0, max: 1, step: 0.05, value: base.wear, change: (v) => change('wear', v) });
    inner.slide({ key: 'corruption', label: 'Corruption', min: 0, max: 1, step: 0.05, value: base.corruption, change: (v) => change('corruption', v) });
    inner.choice({ key: 'alive', label: 'État', value: base.alive ? '1' : '0', options: [['0', 'Abandonné'], ['1', 'Habité']], change: (v) => change('alive', v === '1', 0) });
  };
  knobs();
  panel.group('Regarder');
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  /** `away`: m from the fronts, at the height of whoever stands there. */
  const frame = (away = 0) => {
    const long = Math.max(8, stands.reduce((sum, { design: { width } }) => sum + width + (joined ? 0 : 3.2), 0)), high = Math.max(4, ...stands.map(({ size }) => (size.isEmpty() ? 4 : size.max.y))), { camera } = stage, half = Math.tan((camera.fov * Math.PI) / 360);
    // What the open panel covers is not a place to show anything: the row stands in the middle of the rest.
    const cover = panel.root.offsetWidth && !document.documentElement.classList.contains('bare') && innerWidth > 700 ? panel.root.getBoundingClientRect().right / innerWidth : 0, clear = 1 - cover;
    const back = away || Math.max((high + 2.5) / 2 / half, long / 2 / (half * camera.aspect * clear) + 2) + 1, at = spot(-back * half * camera.aspect * cover, 0);
    // The foot of the walls low in the picture: less paving, more sky for the roofs.
    stage.orbit.lift = Math.max(high * 0.42, away ? 0 : back * half * 0.5);
    stage.orbit.look(at.x, at.z, back, TURN - (away ? 0 : 0.2), away ? 0.012 : 0.05);
  };
  const from = (away: number) => () => { if (stage.mode !== 'orbit') stage.setMode('orbit'); frame(away); };
  panel.button('Toute la rangée', from(0)); panel.button('À 50 m', from(50)); panel.button('À 200 m', from(200)); panel.button('À 500 m', from(500));
  panel.toggle('shapes', 'Silhouettes', shapes, (on) => { shapes = on; board.hidden = !on; if (on && stands.every(({ model }) => model)) drawShapes(); });
  panel.group('Garder');
  const row = document.createElement('div');
  row.className = 'studio-kept';
  panel.put(row);
  const showKept = () => row.replaceChildren(...kept.map(({ design, picture }) => { const button = document.createElement('button'), img = new Image(); button.type = 'button'; img.src = picture; img.alt = TYPES[design.type].name; button.append(img); button.addEventListener('click', () => take(design)); return button; }));
  showKept();
  panel.button('Planche comparative', () => void sheet().then((page) => page.toBlob((blob) => { if (blob) save(blob, `jpl-studio-${base.type}-${axis}.png`); })));
  panel.button('Exporter la composition', () => save(new Blob([JSON.stringify({ version: 1, hour: stage.daylight.hour, joined, designs: stands.map(({ design }) => design) }, null, 2)], { type: 'application/json' }), `jpl-composition-${base.type}.json`));
  const file = document.createElement('input');
  file.type = 'file'; file.accept = 'application/json';
  file.addEventListener('change', () => void file.files?.[0]?.text().then((text) => {
    const { designs } = JSON.parse(text) as { designs?: Design[] };
    if (!Array.isArray(designs) || !designs.length) throw new Error('vide');
    kept = [...designs.filter((one) => one && one.type in TYPES).map((one) => ({ design: settle(one), picture: '' })), ...kept].slice(0, MOST);
    axis = 'kept'; axes.set('kept'); soon(0);
    // Their pictures are taken as they stand up.
    return ready.then(async () => { for (const one of stands) { const own = kept.find(({ design }) => same(design, one.design)); if (own && !own.picture) own.picture = (await snap(one, 232, 174)).toDataURL('image/jpeg', 0.75); } shelf.write(kept); showKept(); frame(); });
  }).catch(() => stage.say('Ce fichier n’est pas une composition du studio')).finally(() => { file.value = ''; }));
  file.hidden = true;
  panel.put(file);
  panel.button('Importer une composition', () => file.click());
  const facts = panel.facts();
  photoMode(panel, stage);

  ready = build();
  await ready;
  if (mode === 'orbit') { stage.setMode('orbit'); frame(); }
  Object.assign(window, { __lab: { stage, stands, forge, frame, sheet, snap, get ready() { return ready; }, set(wish: Partial<Design> & { compare?: Axis; count?: number; joined?: boolean }) { const { compare, count: n, joined: j, ...rest } = wish; if (compare) axis = compare; if (n) count = n; if (j !== undefined) joined = j; base = settle({ ...base, ...rest }); ready = build(); return ready; } } });
  stage.run();
}
