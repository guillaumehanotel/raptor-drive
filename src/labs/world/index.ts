import rulerIcon from '@tabler/icons/outline/ruler-measure.svg?raw';
import wholeIcon from '@tabler/icons/outline/arrows-maximize.svg?raw';
import {
  CATEGORIES, type Category, CATEGORY_NAMES, CRITERIA, type Criterion, DESERTS, defaultConfig, type Desert, fromQuery, type Known, LIMIT_NAMES, LIMITS, type Limit, parseConfig, type PlaceSpec, type Point, PRESETS, Progress, type RealmConfig,
  REGION_NAMES, SIDE_NAMES, type Side, type Speeds, SPEEDS, STAGES, toQuery,
} from '../../realm';
import { asked, askedNumber, keep, Panel } from '../ui';
import { Crew } from './crew';
import { openGallery } from './gallery';
import { type Layer, LAYERS, levels, View } from './view';
import type { Sheet } from './worker';
import './world.css';

const CONTENTS = { planned: 'Décrit dans les documents', scenery: 'Décor existant, sans activité', free: 'Emplacement libre' };
const DRAFT = 'jpl-realm:draft', OPENED = 'jpl-realm:opened';
const km = (m: number) => `${(m / 1000).toFixed(m < 9950 ? 1 : 0).replace('.', ',')} km`;
const clock = (s: number) => (s < 90 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')}`);
const whole = (n: number) => Math.round(n).toLocaleString('fr');
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text) e.textContent = text; if (className) e.className = className; return e; };
const button = (label: string, run: () => void, className = '') => { const b = make('button', label, className); b.type = 'button'; b.addEventListener('click', run); return b; };

/** The map an address asks for: a kept one, a draft of this device, or a seed and its settings. */
async function askedConfig(): Promise<RealmConfig> {
  const query = new URLSearchParams(location.search), name = query.get('map');
  try {
    if (name === 'draft') { const kept = localStorage.getItem(DRAFT); if (kept) return parseConfig(kept); }
    if (name && /^[a-z0-9-]+$/.test(name) && name !== 'draft') return parseConfig(await (await fetch(`${import.meta.env.BASE_URL}realms/${name}.json`)).text());
    if (!name && !query.has('seed')) return parseConfig(await (await fetch(`${import.meta.env.BASE_URL}realms/recommended.json`)).text());
  } catch (error) { console.info('Carte par défaut', error); }
  return fromQuery(query);
}

export async function open(): Promise<void> {
  const config = await askedConfig(), visit = new URLSearchParams(location.search).get('visit');
  if (visit) {
    const [x, z] = visit.split(',').map(Number);
    if (Number.isFinite(x) && Number.isFinite(z)) return (await import('./visit')).open(opened(config), { x, z });
  }
  openMap(config);
}

/** The same map with everything already found, when this tab has just shown it. */
function opened(config: RealmConfig): RealmConfig {
  try {
    const kept = JSON.parse(sessionStorage.getItem(OPENED) ?? 'null') as { asked: string; config: RealmConfig } | null;
    if (kept?.asked === JSON.stringify(config)) return kept.config;
  } catch { /* no storage: found again */ }
  return config;
}

function openMap(first: RealmConfig): void {
  document.body.classList.add('mapping');
  let config = first, sheet: Sheet | null = null, progress = new Progress(config.name), measuring = false, moving: PlaceSpec | null = null, later = 0;
  const crew = new Crew(), view = new View(crew, document.body), panel = new Panel('Carte du monde fini'), hidden = new Set<Category>();
  const speeds: Speeds = { ...SPEEDS, road: askedNumber('road', SPEEDS.road), offroad: askedNumber('off', SPEEDS.offroad) }, boost = { speed: askedNumber('boost', 290), share: askedNumber('boosted', 30) };
  const tools = make('div'), card = make('section'), scale = make('div'), busy = make('div', 'Le monde se dessine');
  tools.id = 'realm-tools'; card.id = 'realm-card'; scale.id = 'realm-scale'; busy.id = 'realm-busy';
  card.hidden = true;
  busy.setAttribute('role', 'status');
  document.body.append(tools, card, scale, busy);
  view.inset = innerWidth >= 900 && !document.body.classList.contains('bare') ? 330 : 0;
  view.style = Crew.style(asked('style', 'relief'));
  view.stageOf = (p) => progress.of(p.id);
  view.hidden = (p) => hidden.has(p.category);

  // ---- The address, and who works
  const point = () => { keep('at', `${Math.round(view.x + view.inset / 2 / view.scale)},${Math.round(view.z)},${view.scale.toFixed(4)}`); };
  const address = () => {
    for (const key of ['seed', 'size', 'ragged', 'layout', 'shares', 'limits', 'map']) keep(key, null);
    if (config.places || config.closed) { localStorage.setItem(DRAFT, JSON.stringify(config)); keep('map', 'draft'); } else for (const [key, value] of Object.entries(toQuery(config))) keep(key, value);
  };
  const launch = () => { busy.hidden = false; busy.textContent = 'Le monde se dessine'; crew.open(config); };
  /** A setting of the map has changed. What was placed by hand no longer means anything on another ground. */
  const change = (more: Partial<RealmConfig>, wait = 350) => {
    const { places: _p, roads: _r, zones: _z, without: _w, closed: _c, ...bare } = config;
    config = { ...bare, ...more, name: `Carte ${more.seed ?? config.seed}` };
    address();
    clearTimeout(later);
    later = window.setTimeout(() => { fresh = true; launch(); }, wait);
  };
  /** Something was changed by hand: the rest stays where it is. */
  const edit = (run: (places: PlaceSpec[]) => PlaceSpec[]) => {
    const base = sheet!.config, places = run(base.places!.map((p) => ({ ...p })));
    config = { ...base, places };
    address();
    launch();
  };
  let fresh = !new URLSearchParams(location.search).has('at');
  crew.onTile = () => view.touch();
  crew.onClosed = (closed) => { view.extent = closed; if (!fresh) return view.touch(); view.clear(); view.fit(closed.width + 3000, closed.height + 3000); };
  crew.onFail = (why) => { busy.hidden = false; busy.textContent = `La carte n’a pas pu se dessiner : ${why}`; };
  crew.onSheet = (found) => {
    sheet = found;
    progress = new Progress(config.name);
    busy.hidden = true;
    view.show(found);
    if (fresh) view.fit(found.config.width + 3000, found.config.height + 3000);
    fresh = false;
    try { sessionStorage.setItem(OPENED, JSON.stringify({ asked: JSON.stringify(config), config: found.config })); } catch { /* the visit will find it again */ }
    showMarks();
    showAtlas();
    if (view.trace?.b) void measure();
    if (view.chosen && 'id' in view.chosen) { const { id } = view.chosen, again = found.config.places!.find((p) => p.id === id) ?? null; view.chosen = again; if (again) void inspect(again, again); else card.hidden = true; }
    Object.assign((window as unknown as { __lab: object }).__lab, { sheet: found });
  };

  // ---- Settings
  panel.group('Monde');
  const seedRow = make('div', '', 'number'), seed = make('input');
  Object.assign(seed, { type: 'number', min: 0, max: 999999, value: config.seed });
  seed.setAttribute('aria-label', 'Graine');
  const setSeed = (value: number, wait?: number) => { const next = Math.max(0, Math.min(999999, Math.floor(value) || 0)); seed.value = String(next); change({ ...defaultConfig(next), width: config.width, height: config.height, ragged: config.ragged, shares: config.shares, layout: config.layout }, wait); };
  seed.addEventListener('change', () => setSeed(Number(seed.value)));
  seedRow.append('Graine', seed, button('−', () => setSeed(Number(seed.value) - 1)), button('+', () => setSeed(Number(seed.value) + 1)), button('Hasard', () => setSeed(Math.floor(Math.random() * 100000), 0)));
  panel.put(seedRow);
  const sizeName = () => PRESETS.find(([, w, h]) => w === config.width && h === config.height)?.[0] ?? '';
  // (`choice` and `slide` keep a value in the address under their key: the map writes its own, right after.)
  const own = (key: string) => keep(key, null);
  const sizes = panel.choice({ key: 'preset', label: 'Dimensions, en km', options: PRESETS.map(([name]) => [name, name]), value: sizeName(), change: (name) => { own('preset'); const [, w, h] = PRESETS.find(([n]) => n === name)!; wide.set(w / 1000); deep.set(h / 1000); own('width'); own('height'); change({ width: w, height: h }); } });
  const resize = () => { sizes.set(sizeName()); own('preset'); };
  const wide = panel.slide({ key: 'width', label: 'Largeur', min: 16, max: 72, step: 2, value: config.width / 1000, unit: 'km', change: (v) => { own('width'); change({ width: v * 1000 }); resize(); } });
  const deep = panel.slide({ key: 'height', label: 'Hauteur', min: 16, max: 72, step: 2, value: config.height / 1000, unit: 'km', change: (v) => { own('height'); change({ height: v * 1000 }); resize(); } });
  panel.slide({ key: 'rag', label: 'Bords irréguliers', min: 0, max: 1, step: 0.1, value: config.ragged, change: (v) => { own('rag'); change({ ragged: v }); } });

  panel.group('Régions', false);
  panel.choice({ key: 'lay', label: 'Disposition', options: [['crown', 'En couronne'], ['rows', 'En deux rangées']], value: config.layout, change: (v) => { own('lay'); change({ layout: v as RealmConfig['layout'] }); } });
  for (const d of DESERTS) panel.slide({ key: `part-${d}`, label: REGION_NAMES[d], min: 0.2, max: 3, step: 0.1, value: config.shares[d], change: (v) => { own(`part-${d}`); change({ shares: { ...config.shares, [d]: v } }); } });

  panel.group('Limites naturelles', false);
  const rose = make('div', '', 'rose');
  for (const side of ['nw', 'n', 'ne', 'w', null, 'e', 'sw', 's', 'se'] as (Side | null)[]) {
    if (!side) { rose.append(make('span')); continue; }
    const label = make('label', SIDE_NAMES[side]), select = make('select');
    for (const limit of LIMITS) select.append(new Option(LIMIT_NAMES[limit], limit, false, config.limits[side] === limit));
    select.addEventListener('change', () => change({ limits: { ...config.limits, [side]: select.value as Limit } }));
    label.append(select);
    rose.append(label);
  }
  panel.put(rose);

  panel.group('Calques');
  const heightKey = make('div', '', 'key');
  for (const [color, label] of levels().filter((_, n) => n % 2 === 0)) { const one = make('span', label); one.style.setProperty('--c', color); heightKey.append(one); }
  heightKey.hidden = view.style !== 'heights';
  heightKey.style.display = heightKey.hidden ? 'none' : '';
  panel.choice({ key: 'style', label: 'Fond', options: [['relief', 'Terrain'], ['heights', 'Hauteurs, en m']], value: view.style, change: (v) => { view.style = Crew.style(v); heightKey.style.display = v === 'heights' ? '' : 'none'; view.touch(); } });
  panel.put(heightKey);
  const chosenLayers = asked('layers', '').split(',').filter((l) => l in LAYERS), layerBox = make('div', '', 'layers');
  if (chosenLayers.length) for (const l of Object.keys(LAYERS) as Layer[]) view.layers[l] = chosenLayers.includes(l);
  for (const [name, label] of Object.entries(LAYERS) as [Layer, string][]) {
    const row = make('label', '', 'toggle'), input = make('input');
    Object.assign(input, { type: 'checkbox', checked: view.layers[name] });
    input.addEventListener('change', () => { view.layers[name] = input.checked; keep('layers', (Object.keys(LAYERS) as Layer[]).filter((l) => view.layers[l]).join(',')); view.touch(); });
    row.append(input, label);
    layerBox.append(row);
  }
  panel.put(layerBox);

  panel.group('Vitesses tenues', false);
  const rate = (key: string, label: string, value: number, min: number, max: number, unit: string, set: (v: number) => void) => panel.slide({ key, label, min, max, step: 5, value, unit, change: (v) => { set(v); if (view.trace?.b) void measure(); } });
  rate('road', 'Sur la route', speeds.road, 50, 240, 'km/h', (v) => { speeds.road = v; });
  rate('off', 'Hors piste', speeds.offroad, 20, 200, 'km/h', (v) => { speeds.offroad = v; });
  rate('boost', 'Avec le boost', boost.speed, 200, 320, 'km/h', (v) => { boost.speed = v; });
  rate('boosted', 'Part du trajet en boost', boost.share, 0, 100, '%', (v) => { boost.share = v; });

  panel.group('Atlas', false);
  const atlasBox = make('div', '', 'bars');
  panel.put(atlasBox);
  let armed = 0;
  const wipe = panel.button('Remettre l’atlas à zéro', () => { if (!armed) { wipe.textContent = 'Confirmer la remise à zéro'; armed = window.setTimeout(() => { armed = 0; wipe.textContent = 'Remettre l’atlas à zéro'; }, 4000); return; } clearTimeout(armed); armed = 0; wipe.textContent = 'Remettre l’atlas à zéro'; progress.reset(); showAtlas(); view.touch(); });
  const showAtlas = () => {
    if (!sheet) return;
    const row = (name: string, region?: Desert) => { const t = progress.tally(sheet!.config.places!, region), bar = make('i'); bar.style.setProperty('--share', String(progress.share(sheet!.config.places!, region))); return [make('span', name), bar, make('b', `${t.known}/${t.total}`)]; };
    atlasBox.replaceChildren(...row('Tout le monde'), ...DESERTS.flatMap((d) => row(REGION_NAMES[d], d)));
  };

  panel.group('Lieux', false);
  const kinds = make('div', '', 'layers');
  panel.put(kinds);
  const showKinds = () => kinds.replaceChildren(...CATEGORIES.map((c) => {
    const row = make('label', '', 'toggle'), input = make('input');
    Object.assign(input, { type: 'checkbox', checked: !hidden.has(c) });
    input.addEventListener('change', () => { if (input.checked) hidden.delete(c); else hidden.add(c); view.touch(); });
    row.append(input, `${CATEGORY_NAMES[c]} ${sheet!.config.places!.filter((p) => p.category === c).length}`);
    return row;
  }));

  panel.group('Notes de cette carte', false);
  const marksBox = make('div', '', 'bars');
  panel.put(marksBox);
  const showMarks = () => {
    showKinds();
    const { marks, total, figures } = sheet!.marks, bar = make('i');
    bar.style.setProperty('--share', String(total / 100));
    marksBox.replaceChildren(make('span', 'Ensemble'), bar, make('b', String(Math.round(total))), make('span', `${whole(figures.area)} km², ${whole(figures.roads)} km de routes, ${figures.places} lieux`, 'about'), ...(Object.keys(CRITERIA) as Criterion[]).flatMap((c) => {
      const one = make('i');
      one.style.setProperty('--share', String(marks[c].mark));
      return [make('span', CRITERIA[c]), one, make('b', String(Math.round(marks[c].mark * 100))), make('span', marks[c].about, 'about')];
    }));
  };

  panel.group('Fichier');
  const files = make('div', '', 'row'), picker = make('input');
  Object.assign(picker, { type: 'file', accept: '.json,application/json', hidden: true });
  picker.addEventListener('change', async () => {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    try { config = parseConfig(await file.text()); fresh = true; address(); seed.value = String(config.seed); launch(); } catch (error) { busy.hidden = false; busy.textContent = error instanceof SyntaxError ? 'Ce fichier n’est pas du JSON lisible.' : (error as Error).message; }
  });
  const link = button('Copier le lien', async () => { try { await navigator.clipboard.writeText(location.href); link.textContent = 'Lien copié'; } catch { link.textContent = 'Copie refusée'; } setTimeout(() => { link.textContent = 'Copier le lien'; }, 1800); });
  files.append(button('Exporter', () => {
    if (!sheet) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(sheet.config, null, 1)], { type: 'application/json' })), a = make('a');
    Object.assign(a, { href: url, download: `jpl-carte-${sheet.config.seed}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }), button('Importer', () => picker.click()), link, button('Cartes retenues', () => openGallery()), picker);
  panel.put(files);

  // ---- Tools over the map
  const ruler = button('', () => { measuring = !measuring; ruler.setAttribute('aria-pressed', String(measuring)); if (!measuring) { view.trace = null; card.hidden = true; view.touch(); } else ask('Touchez le départ sur la carte'); });
  ruler.innerHTML = rulerIcon;
  ruler.title = ruler.ariaLabel = 'Mesurer un trajet';
  const all = button('', () => view.fit((sheet?.config.width ?? 42000) + 3000, (sheet?.config.height ?? 32000) + 3000));
  all.innerHTML = wholeIcon;
  all.title = all.ariaLabel = 'Voir toute la carte';
  const closer = button('+', () => view.zoom(1.6)), further = button('−', () => view.zoom(1 / 1.6));
  closer.ariaLabel = 'Agrandir';
  further.ariaLabel = 'Réduire';
  tools.append(closer, further, all, ruler);
  const press = make('style');
  press.textContent = '#realm-tools [aria-pressed=true] { background: var(--amber); color: var(--graphite); }';
  document.head.append(press);

  let kept = 0;
  view.onMove = () => { clearTimeout(kept); kept = window.setTimeout(point, 400); rule(); };
  const rule = () => {
    const long = [100, 200, 500, 1000, 2000, 5000, 10000].find((m) => m * view.scale > 70) ?? 10000;
    scale.style.width = `${long * view.scale}px`;
    scale.textContent = long < 1000 ? `${long} m` : `${long / 1000} km`;
  };
  setInterval(rule, 300);

  // ---- The card of what was touched
  const close = () => { card.hidden = true; view.chosen = null; moving = null; view.touch(); };
  const shut = () => { const b = button('×', close, 'close'); b.ariaLabel = 'Fermer'; return b; };
  const ask = (text: string) => { card.hidden = false; card.replaceChildren(make('h2', text), shut()); };
  const table = (rows: [string, string][]) => { const list = make('dl'); for (const [name, value] of rows) list.append(make('dt', name), make('dd', value)); return list; };
  const visit = (p: Point) => { point(); keep('visit', `${Math.round(p.x)},${Math.round(p.z)}`); location.reload(); };

  const inspect = async (at: Point, place: PlaceSpec | null) => {
    const facts = await crew.inspect(at), what = place ?? at;
    if (view.chosen !== what) return;
    const near = sheet!.config.places!.filter((p) => p !== place).map((p) => ({ p, d: Math.hypot(p.x - at.x, p.z - at.z) })).sort((a, b) => a.d - b.d)[0];
    const ground = facts.salt > 0.5 ? 'Sel' : facts.rock > 0.5 ? 'Roche' : facts.mud > 0.4 ? 'Vase' : facts.gravel > 0.5 ? 'Gravier' : 'Sable';
    const rows: [string, string][] = [['Hauteur', `${Math.round(facts.height)} m`], ['Sol', `${ground}, pente ${Math.round(facts.slope * 100)} %`], ['Frontière', facts.edge > 0 ? `${LIMIT_NAMES[facts.limit]} à ${km(facts.edge)}` : 'Hors du monde'], ['Position', `${whole(at.x)} ; ${whole(at.z)}`]];
    if (facts.corruption > 0.05) rows.unshift(['Corruption', `${Math.round(facts.corruption * 100)} %`]);
    if (near && !place) rows.push([near.p.name, km(near.d)]);
    const inside = facts.edge > 40, actions = make('div', '', 'row');
    if (inside) actions.append(button('Visiter ici', () => visit(at), 'main'));
    actions.append(button('Mesurer d’ici', () => { measuring = true; ruler.setAttribute('aria-pressed', 'true'); view.trace = { a: { x: at.x, z: at.z }, b: null, road: null, land: null }; view.touch(); ask('Touchez l’arrivée sur la carte'); }));
    card.hidden = false;
    const parts: HTMLElement[] = [make('h2', place?.name ?? REGION_NAMES[facts.region as Desert]), shut()];
    if (place) {
      parts.push(make('p', `${CATEGORY_NAMES[place.category]} · ${REGION_NAMES[place.region]}`));
      rows.push(['Contenu', CONTENTS[place.content]], ['Identifiant', place.id]);
      const stages = make('div', '', 'stages');
      const set = () => stages.replaceChildren(...STAGES.map((name, n) => { const b = button(name, () => { progress.set(place.id, n as Known); set(); showAtlas(); view.touch(); }); b.setAttribute('aria-pressed', String(progress.of(place.id) === n)); return b; }));
      set();
      actions.append(button('Déplacer', () => { moving = place; ask(`Touchez le nouvel emplacement ${place.name}`.replace(` ${place.name}`, ` : ${place.name}`)); }));
      if (place.category !== 'capital') actions.append(button('Retirer', () => { view.chosen = null; card.hidden = true; edit((places) => places.filter((p) => p.id !== place.id)); }));
      parts.push(table(rows), stages, actions);
    } else {
      if (inside) actions.append(button('Ajouter un lieu', () => form(at, facts.region as Desert)));
      parts.push(table(rows), actions);
    }
    card.replaceChildren(...parts);
  };

  const form = (at: Point, region: Desert) => {
    const box = make('form'), name = make('input'), kind = make('select'), ok = make('button', 'Ajouter', 'main');
    name.required = true;
    name.placeholder = 'Nom';
    name.setAttribute('aria-label', 'Nom du lieu');
    kind.setAttribute('aria-label', 'Catégorie');
    for (const c of CATEGORIES) if (c !== 'capital') kind.append(new Option(CATEGORY_NAMES[c], c));
    kind.value = 'story';
    ok.type = 'submit';
    box.append(name, kind, ok);
    box.addEventListener('submit', (e) => {
      e.preventDefault();
      const category = kind.value as Category, base = `${category}.${name.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lieu'}`;
      let id = base;
      for (let n = 2; sheet!.config.places!.some((p) => p.id === id); n++) id = `${base}-${n}`;
      card.hidden = true;
      view.chosen = null;
      edit((places) => [...places, { id, category, name: name.value.trim(), x: Math.round(at.x), z: Math.round(at.z), radius: { town: 300, village: 130, city: 650, relay: 45 }[category as string] ?? 60, content: 'free', region }]);
    });
    card.replaceChildren(make('h2', 'Nouveau lieu'), shut(), box);
    name.focus();
  };

  const measure = async () => {
    const trace = view.trace!, { a, b } = trace;
    if (!b) return;
    const { road, land } = await crew.route(a, b, { ...speeds, highway: speeds.road * SPEEDS.highway / SPEEDS.road, track: speeds.road * SPEEDS.track / SPEEDS.road, lane: speeds.road / 3 });
    if (view.trace !== trace) return;
    Object.assign(trace, { road, land });
    view.touch();
    // The boost replaces the speed held on a part of the way, by its length.
    const faster = (route: NonNullable<typeof road>, most: number) => { const mean = route.distance / route.duration, part = boost.share / 100, quick = Math.max(mean, Math.min(most, boost.speed) / 3.6); return route.duration * (1 - part) + route.distance * part / quick; };
    const nameOf = (p: Point) => sheet!.config.places!.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1)?.name ?? `${whole(p.x)} ; ${whole(p.z)}`;
    const rows: [string, string][] = [['À vol d’oiseau', km(Math.hypot(a.x - b.x, a.z - b.z))]];
    for (const [name, way, most] of [['Par la route', road, 400], ['Hors piste', land, boost.speed * 0.5]] as const) if (way) {
      rows.push([name, `${km(way.distance)}, ${clock(way.duration)}`], [`${name}, avec le boost`, clock(faster(way, most))]);
      if (way.off > 0 && way === road) rows.push(['dont hors route', km(way.off)]);
    } else rows.push([name, name === 'Hors piste' ? 'Infranchissable' : 'Aucune']);
    card.hidden = false;
    card.replaceChildren(make('h2', `${nameOf(a)} → ${nameOf(b)}`), shut(), table(rows));
  };

  view.onTap = (at, place) => {
    if (!sheet) return;
    const to = place ? { x: place.x, z: place.z } : at;
    if (moving) { const { id } = moving; moving = null; edit((places) => places.map((p) => (p.id === id ? { ...p, x: Math.round(at.x), z: Math.round(at.z) } : p))); return; }
    if (measuring) {
      if (!view.trace || view.trace.b) { view.trace = { a: to, b: null, road: null, land: null }; ask('Touchez l’arrivée sur la carte'); } else { view.trace = { ...view.trace, b: to }; void measure(); }
      view.touch();
      return;
    }
    view.chosen = place ?? at;
    view.touch();
    void inspect(to, place);
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (measuring) ruler.click(); close(); } });

  // ---- Off we go
  const from = asked('at', '').split(',').map(Number);
  if (from.length === 3 && from.every(Number.isFinite)) view.go(from[0], from[1], from[2]); else view.fit(config.width + 3000, config.height + 3000);
  (window as unknown as { __lab: object }).__lab = { view, crew, sheet: null, get config() { return config; }, progress: () => progress };
  launch();
  if (new URLSearchParams(location.search).has('gallery')) openGallery();
}
