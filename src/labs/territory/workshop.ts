import './territory.css';
import { DESERTS, EASY, GROUNDS, LAYERS, OFFROAD, PLACE_KINDS, ROAD_KINDS, Routes, type Trip, World, type WorldSpec, parseWorld, spell, writeWorld } from '../../world';
import { Panel, asked, askedNumber, keep } from '../ui';
import { MapView, type Point } from './map';
import { dropWorking, keepWorking, kept, listed, load, offer, pick, save } from './store';

/**
 * THE WORKSHOP OF THE WORLD. The sheet of the story world, seen from above with its layers, and everything on it one can
 * take hold of: places, roads, heights, tables of rock, the old sea, regions, limits. A change is drawn at once, measured
 * (distances, slopes, driving times), kept as a working copy, and one click away from a visit on foot or at the wheel.
 */
type Group = 'places' | 'roads' | 'relief' | 'water' | 'lands';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Item = any; // the things of a sheet have nothing in common but being moved the same way
interface Thing { kind: string; item: Item; list: Item[]; name: string; shape: 'point' | 'line' | 'area'; color: string }
type Kind = 'text' | 'number' | 'area' | readonly string[];
const GROUPS: [Group, string][] = [['places', 'Lieux'], ['roads', 'Routes'], ['relief', 'Relief'], ['water', 'Eau, réseau'], ['lands', 'Régions, limites']];
const STATES = ['dry', 'trickle', 'running'] as const;
const FIELDS: Record<string, [key: string | number, label: string, kind: Kind][]> = {
  place: [['name', 'Nom', 'text'], ['kind', 'Nature', PLACE_KINDS], ['radius', 'Rayon (m)', 'number'], ['flat', 'Replat (m)', 'number'], ['about', 'Ce qu’on y voit', 'area'], ['role', 'Pourquoi là', 'area']],
  road: [['name', 'Nom', 'text'], ['kind', 'Type', ROAD_KINDS], ['state', 'État', ['kept', 'worn', 'buried', 'cut']], ['about', 'En bref', 'area']],
  level: [[2, 'Altitude (m)', 'number'], [3, 'Portée (m)', 'number']],
  mesa: [['name', 'Nom', 'text'], ['r', 'Rayon (m)', 'number'], ['h', 'Hauteur (m)', 'number'], ['tiers', 'Gradins', 'number']],
  dune: [['r', 'Rayon (m)', 'number'], ['rise', 'Hauteur des dunes (m)', 'number'], ['lane', 'Entre deux crêtes (m)', 'number']],
  plateau: [['name', 'Nom', 'text'], ['rise', 'Hauteur (m)', 'number'], ['jag', 'Découpe du bord (m)', 'number'], ['wall', 'Part de paroi (0 à 1)', 'number']],
  basin: [['name', 'Nom', 'text'], ['level', 'Ancien niveau de l’eau (m)', 'number'], ['floor', 'Fond (m)', 'number'], ['shore', 'Largeur de la grève (m)', 'number']],
  canyon: [['name', 'Nom', 'text'], ['sheer', 'Raideur des parois (0 à 1)', 'number']],
  ridge: [['name', 'Nom', 'text'], ['half', 'Demi-largeur (m)', 'number']],
  region: [['name', 'Nom', 'text'], ['desert', 'Désert', DESERTS], ['rough', 'Rugosité (m)', 'number'], ['about', 'En bref', 'area']],
  limit: [['name', 'Nom', 'text'], ['kind', 'Nature', ['rampart', 'sink', 'storm', 'customs', 'roots', 'sandsea']], ['about', 'En bref', 'area']],
  river: [['name', 'Nom', 'text'], ['state', 'Aujourd’hui', STATES], ['about', 'En bref', 'area']],
  spring: [['name', 'Nom', 'text'], ['state', 'Aujourd’hui', STATES], ['about', 'En bref', 'area']],
  aquifer: [['name', 'Nom', 'text'], ['about', 'En bref', 'area']],
  conduit: [['name', 'Nom', 'text'], ['kind', 'Nature', ['root', 'aqueduct', 'pipe', 'canal']], ['state', 'Aujourd’hui', [...STATES, 'broken']], ['about', 'En bref', 'area']],
  work: [['name', 'Nom', 'text'], ['kind', 'Nature', ['collector', 'dam', 'pump', 'tower', 'gate', 'wheel', 'well', 'depot']], ['about', 'En bref', 'area']],
  blight: [['name', 'Nom', 'text'], ['strength', 'Force (0 à 1)', 'number'], ['about', 'En bref', 'area']],
};
/** What a point of a line carries besides its place. */
const CARRIED: Record<string, [column: number, label: string][]> = { canyon: [[2, 'Fond ici (m)'], [3, 'Demi-largeur du fond ici (m)']], ridge: [[2, 'Hauteur ici (m)']] };
const NEW: [kind: string, label: string, group: Group][] = [['place', 'Un lieu', 'places'], ['road', 'Une route', 'roads'], ['level', 'Un point d’altitude', 'relief'], ['mesa', 'Un rocher isolé', 'relief'], ['dune', 'Un champ de dunes', 'relief'], ['plateau', 'Un plateau', 'relief'], ['basin', 'Un lac sec', 'relief'], ['canyon', 'Un canyon', 'relief'], ['ridge', 'Une crête', 'relief'], ['river', 'Une rivière', 'water'], ['spring', 'Une source', 'water'], ['conduit', 'Une conduite', 'water'], ['work', 'Un ouvrage', 'water'], ['blight', 'Une zone corrompue', 'water'], ['region', 'Une région', 'lands'], ['limit', 'Une limite', 'lands']];

function thingsOf(spec: WorldSpec, group: Group): Thing[] {
  const out: Thing[] = [], add = (kind: string, list: Item[], shape: Thing['shape'], color: string, name: (item: Item) => string = (item) => item.name ?? item.id) => { for (const item of list) out.push({ kind, item, list, shape, color, name: name(item) }); };
  if (group === 'places') add('place', spec.places, 'point', '#ff7a5c');
  if (group === 'roads') add('road', spec.roads, 'line', '#ffe27a');
  if (group === 'relief') {
    add('plateau', spec.relief.plateaus, 'area', '#ffb070'); add('basin', spec.relief.basins, 'area', '#5fd0e0'); add('canyon', spec.relief.canyons, 'line', '#ff9a6a'); add('ridge', spec.relief.ridges, 'line', '#d9a066');
    add('dune', spec.relief.dunes, 'point', '#ffd24a', (item) => item.id); add('mesa', spec.relief.mesas, 'point', '#ffb070'); add('level', spec.relief.levels, 'point', '#ffffff', (item) => `${item[2]} m`);
  }
  if (group === 'water') { add('aquifer', spec.water.aquifers, 'area', '#7ac8ff'); add('blight', spec.blight, 'area', '#c08aff'); add('river', spec.water.rivers, 'line', '#7ac8ff'); add('conduit', spec.network.conduits, 'line', '#d0a0ff'); add('spring', spec.water.springs, 'point', '#7ac8ff'); add('work', spec.network.works, 'point', '#5fe0d8'); }
  if (group === 'lands') { add('region', spec.regions, 'area', '#ffffff'); add('limit', spec.limits, 'line', '#ff7a5c'); }
  return out;
}
const placeOf = (t: Thing): [number, number] => (t.kind === 'level' ? [t.item[0], t.item[1]] : [t.item.x, t.item.z]);
const toLine = (points: number[][], at: Point, closed: boolean): { gap: number; after: number } => {
  let gap = Infinity, after = 0;
  for (let k = 0; k < points.length - (closed ? 0 : 1); k++) {
    const a = points[k], b = points[(k + 1) % points.length], bx = b[0] - a[0], bz = b[1] - a[1], t = Math.min(1, Math.max(0, ((at.x - a[0]) * bx + (at.z - a[1]) * bz) / (bx * bx + bz * bz || 1))), d = Math.hypot(at.x - a[0] - t * bx, at.z - a[1] - t * bz);
    if (d < gap) { gap = d; after = k; }
  }
  return { gap, after };
};
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const node = Object.assign(document.createElement(tag), props); node.append(...kids); return node; };
const km = (m: number): string => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 2 : 1).replace('.', ',')} km`);

export async function open(): Promise<void> {
  const list = await listed();
  let id = asked('world', list.canon), { spec, working } = await load(id).catch(() => load(id = list.canon)), world = new World(spec), routes: Routes | null = null;
  const map = new MapView(world), panel = new Panel('Atelier du monde'), read = el('div', { className: 'land-read' }), note = el('div', { className: 'land-note', hidden: true });
  document.body.append(map.root, read, note);
  document.getElementById('scene')!.hidden = true;
  const say = (text: string, stay = 3500) => { note.textContent = text; note.hidden = false; clearTimeout(say.timer); if (stay) say.timer = window.setTimeout(() => { note.hidden = true; }, stay); };
  say.timer = 0;

  let group = asked('edit', 'places') as Group, tool = asked('tool', 'move'), selected: { kind: string; index: number } | null = null, vertex = -1, adding: string | null = null;
  let trace: Point[] = [], trip: { from: Point; to: Point | null; found: Trip | null } | null = null, visitMode = asked('as', 'drive');
  const undo: string[] = [], redo: string[] = [];
  const net = () => (routes ??= new Routes(world));
  const things = () => thingsOf(spec, group);
  const current = (): Thing | null => (selected ? things().find((t) => t.kind === selected!.kind && t.list.indexOf(t.item) === selected!.index) ?? null : null);
  const snap = (v: number) => { const step = map.u > 12 ? 50 : map.u > 3 ? 10 : map.u > 0.8 ? 5 : 1; return Math.round(v / step) * step; };

  // ── what changes the sheet ──
  const rebuild = () => { world = new World(spec); routes = null; map.world = world; map.all(); summary(); };
  const changed = (before: string) => { undo.push(before); if (undo.length > 60) undo.shift(); redo.length = 0; working = true; keepWorking(spec); rebuild(); state(); };
  const swap = (from: string[], to: string[]) => { const text = from.pop(); if (!text) return; to.push(JSON.stringify(spec)); spec = parseWorld(text); working = true; keepWorking(spec); selected = null; rebuild(); inspect(); state(); };
  const edit = (run: () => void) => { const before = JSON.stringify(spec); run(); changed(before); };

  // ── the panel ──
  const files = panel.group('Carte');
  const chooser = el('select', {}, ...list.worlds.map((w) => el('option', { value: w.id, textContent: `${w.name} — ${w.note}`, selected: w.id === id })));
  chooser.addEventListener('change', () => { keep('world', chooser.value); location.reload(); });
  files.put(el('label', { className: 'field' }, 'Monde', chooser));
  const status = files.facts(), actions = el('div', { className: 'row' });
  const button = (label: string, run: () => void) => { const b = el('button', { type: 'button', textContent: label }); b.addEventListener('click', run); return b; };
  actions.append(
    button('Enregistrer', async () => { const wrote = await save(spec); working = !wrote; state(); say(wrote ? `Écrit dans public/world/${spec.id}.json` : 'Cette page ne peut pas écrire dans le dépôt : le fichier est téléchargé, à ranger dans public/world.', 6000); }),
    button('Exporter', () => offer(`${spec.id}.json`, writeWorld(spec))),
    button('Importer', async () => { const text = await pick(); if (!text) return; try { const next = parseWorld(text); edit(() => { spec = { ...next, id: spec.id }; }); selected = null; inspect(); say('Carte importée dans la copie de travail.'); } catch (error) { say(error instanceof Error ? error.message : 'Ce fichier n’est pas une carte.', 6000); } }),
    button('Annuler', () => swap(undo, redo)), button('Refaire', () => swap(redo, undo)),
    button('Revenir au dépôt', async () => { dropWorking(id); spec = await kept(id); working = false; undo.length = redo.length = 0; selected = null; rebuild(); inspect(); state(); say('Copie de travail abandonnée.'); }),
  );
  files.put(actions);
  const facts = files.facts();
  const state = () => { status.textContent = working ? 'Copie de travail, pas encore enregistrée' : `Telle que dans le dépôt${spec.edited ? ` (${spec.edited})` : ''}`; };
  const summary = () => {
    const long: Record<string, number> = {};
    for (const road of world.roads) long[road.spec.kind] = (long[road.spec.kind] ?? 0) + road.length;
    const names: Record<string, string> = { main: 'grandes routes', road: 'routes', track: 'pistes', trail: 'sentiers', rail: 'voie ferrée' }, steep = world.roads.filter((road) => road.strain > 0.004);
    facts.textContent = `${spec.size.width / 1000} × ${spec.size.height / 1000} km · ${spec.places.length} lieux\n${Object.entries(long).map(([kind, m]) => `${names[kind]} ${Math.round(m / 1000)} km`).join(' · ')}${steep.length ? `\nTrop raides : ${steep.map((road) => `${road.spec.name} (+${(road.strain * 100).toFixed(1)} %)`).join(', ')}` : ''}`;
  };

  panel.group('Outil');
  const aim = () => { map.root.classList.toggle('aim', tool !== 'move' || !!adding); };
  panel.choice({ key: 'tool', label: 'Le clic sert à', value: tool, options: [['move', 'Modifier'], ['measure', 'Mesurer'], ['trip', 'Trajet'], ['visit', 'Visiter']], change: (next) => { tool = next; trace = []; trip = null; adding = null; aim(); result(); map.remark(); } });
  panel.choice({ key: 'as', label: 'Visiter', value: visitMode, options: [['drive', 'Au volant'], ['walk', 'À pied'], ['orbit', 'Vue libre']], change: (next) => { visitMode = next; } });
  const out = panel.facts(), profile = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  profile.classList.add('profile'); profile.setAttribute('viewBox', '0 0 268 74'); profile.setAttribute('preserveAspectRatio', 'none');
  panel.put(profile as unknown as HTMLElement);
  /** Heights along a way, drawn small: where it climbs, and how much. */
  const draw = (way: number[][]) => {
    profile.style.display = way.length < 2 ? 'none' : '';
    if (way.length < 2) { profile.innerHTML = ''; return; }
    let long = 0; const at = [0];
    for (let k = 1; k < way.length; k++) at.push(long += Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]));
    const points: [number, number][] = [];
    for (let n = 0, k = 0; n <= 180; n++) { const s = (n / 180) * long; while (k < way.length - 2 && at[k + 1] < s) k++; const t = (s - at[k]) / (at[k + 1] - at[k] || 1); points.push([s, world.height(way[k][0] + (way[k + 1][0] - way[k][0]) * t, way[k][1] + (way[k + 1][1] - way[k][1]) * t)]); }
    const low = Math.min(...points.map((p) => p[1])), high = Math.max(...points.map((p) => p[1])), span = Math.max(20, high - low);
    profile.innerHTML = `<path d="M0 74${points.map(([s, y]) => `L${((s / long) * 268).toFixed(1)} ${(66 - ((y - low) / span) * 58).toFixed(1)}`).join('')}L268 74Z" fill="rgb(232 178 58 / .35)" stroke="#e8b23a" stroke-width="1.2" vector-effect="non-scaling-stroke"/><text x="3" y="11" font-size="9" fill="#f2efe6">${Math.round(high)} m</text><text x="3" y="72" font-size="9" fill="#f2efe6">${Math.round(low)} m</text>`;
  };
  const result = () => {
    if (tool === 'measure') {
      if (trace.length < 2) { out.textContent = 'Touchez la carte, point après point. Double-clic : recommencer.'; draw([]); return; }
      let long = 0, up = 0; const way = trace.map((p) => [p.x, p.z]);
      for (let k = 1; k < trace.length; k++) { const d = Math.hypot(trace[k].x - trace[k - 1].x, trace[k].z - trace[k - 1].z); long += d; for (let s = 1; s <= Math.ceil(d / 20); s++) { const t0 = (s - 1) / Math.ceil(d / 20), t1 = s / Math.ceil(d / 20), rise = world.height(trace[k - 1].x + (trace[k].x - trace[k - 1].x) * t1, trace[k - 1].z + (trace[k].z - trace[k - 1].z) * t1) - world.height(trace[k - 1].x + (trace[k].x - trace[k - 1].x) * t0, trace[k - 1].z + (trace[k].z - trace[k - 1].z) * t0); if (rise > 0) up += rise; } }
      const a = trace[0], b = trace[trace.length - 1];
      out.textContent = `${km(long)}${trace.length > 2 ? ` (${km(Math.hypot(b.x - a.x, b.z - a.z))} à vol d’oiseau)` : ''}\n${Math.round(world.height(a.x, a.z))} m → ${Math.round(world.height(b.x, b.z))} m, ${Math.round(up)} m de montée\nÀ pied : ${spell(long / 4.2)} en courant · hors piste au volant : ${spell(long / OFFROAD)}`;
      draw(way);
    } else if (tool === 'trip') {
      if (!trip?.to) { out.textContent = trip ? 'Touchez l’arrivée.' : 'Touchez le départ, puis l’arrivée.'; draw([]); return; }
      const found = trip.found;
      if (!found) { out.textContent = 'Aucune route ne relie ces deux points.'; draw([]); return; }
      const names = [...new Set(found.legs.map((leg) => leg.road.spec.name))];
      out.textContent = `${km(found.length)} par la route (${km(Math.hypot(trip.to.x - trip.from.x, trip.to.z - trip.from.z))} à vol d’oiseau)\n${spell(found.time)} à fond · ${spell(found.time * EASY)} tranquille\n${names.join(' › ')}`;
      draw(net().path(found));
    } else if (tool === 'visit') { out.textContent = 'Touchez l’endroit où atterrir.'; draw([]); } else { out.textContent = ''; draw([]); }
  };

  panel.group('Modifier');
  panel.choice({ key: 'edit', label: 'Ce qu’on attrape', value: group, options: GROUPS, change: (next) => { group = next as Group; selected = null; inspect(); map.remark(); fill(); } });
  const more = el('select'), box = el('div');
  const fill = () => { more.replaceChildren(el('option', { value: '', textContent: 'Ajouter…' }), ...NEW.filter(([, , g]) => g === group).map(([kind, label]) => el('option', { value: kind, textContent: label }))); };
  more.addEventListener('change', () => { adding = more.value || null; more.value = ''; aim(); if (adding) say('Touchez la carte à l’endroit voulu.', 0); });
  panel.put(el('label', { className: 'field' }, more));
  panel.put(box);
  fill();

  /** The fields of what is selected. */
  const inspect = () => {
    const t = current();
    box.replaceChildren();
    if (!t) { box.append(el('output', { className: 'facts', textContent: 'Touchez un lieu, une ligne ou un point pour le modifier. On le déplace en le tirant ; double-clic sur une ligne pour y ajouter un point, Suppr pour retirer le point choisi.' })); return; }
    const input = (label: string, value: unknown, kind: Kind, set: (value: string) => void) => {
      const control = Array.isArray(kind) ? el('select', {}, ...kind.map((v) => el('option', { value: v, textContent: v, selected: v === value }))) : kind === 'area' ? el('textarea', { value: String(value ?? '') }) : el('input', { type: kind === 'number' ? 'number' : 'text', value: value === undefined ? '' : String(value) });
      control.addEventListener('change', () => set(control.value));
      return el('label', { className: 'field' }, label, control);
    };
    for (const [key, label, kind] of FIELDS[t.kind] ?? []) box.append(input(label, t.item[key], kind, (value) => edit(() => { if (kind === 'number') { if (value === '') delete t.item[key]; else t.item[key] = Number(value); } else if (value === '' && key !== 'name') delete t.item[key]; else t.item[key] = value; })));
    if (vertex >= 0 && t.shape !== 'point') for (const [column, label] of CARRIED[t.kind] ?? []) box.append(input(label, t.item.points[vertex]?.[column], 'number', (value) => edit(() => { t.item.points[vertex][column] = Number(value); })));
    const lines: string[] = [];
    if (t.kind === 'road') { const built = world.roads.find((road) => road.spec === t.item); if (built) { const time = net().timeOn(built, 0, built.length); lines.push(`${km(built.length)}${time ? ` · ${spell(time)} à fond` : ''}`, built.strain > 0.004 ? `Trop raide de ${(built.strain * 100).toFixed(1)} % : rallonger le tracé ou ajouter des lacets` : 'Pente tenue'); } }
    if (t.shape === 'point') { const [x, z] = placeOf(t), near = world.roadNear(x, z, 3000); lines.push(`${Math.round(x)}, ${Math.round(z)} · ${Math.round(world.height(x, z))} m · ${world.regionAt(x, z)?.name ?? 'hors région'}`, near ? `${near.road.spec.name} à ${km(near.gap)}` : 'Aucune route à moins de 3 km'); }
    box.append(el('output', { className: 'facts', textContent: lines.join('\n') }));
    const row = el('div', { className: 'row' });
    if (t.shape === 'point') row.append(button('Visiter', () => go({ x: placeOf(t)[0], z: placeOf(t)[1] })));
    row.append(button('Supprimer', () => { edit(() => { t.list.splice(t.list.indexOf(t.item), 1); }); selected = null; inspect(); }));
    box.append(row);
  };

  panel.group('Trajets', false);
  const table = el('table', { className: 'trips' });
  panel.put(button('Calculer entre les villes', () => {
    const main = spec.places.filter((p) => ['capital', 'city', 'home'].includes(p.kind)), rows: HTMLElement[] = [];
    for (let i = 0; i < main.length; i++) for (let j = i + 1; j < main.length; j++) { const found = net().trip(main[i], main[j]); rows.push(el('tr', {}, el('td', { textContent: `${main[i].name} → ${main[j].name}` }), el('td', { textContent: found ? km(found.length) : '—' }), el('td', { textContent: found ? spell(found.time * EASY) : 'pas de route' }))); }
    table.replaceChildren(...rows);
  }));
  panel.put(table);

  panel.group('Sol');
  panel.choice({ key: 'ground', label: 'Montrer', value: map.ground = asked('ground', 'relief'), options: GROUNDS, change: (next) => { map.ground = next; map.all(); } });
  panel.group('Calques', false);
  const shown = asked('layers', '');
  map.layers = new Set(shown ? shown.split('.') : LAYERS.filter(([, , on]) => on).map(([name]) => name));
  for (const [name, label] of LAYERS) panel.toggle('', label, map.layers.has(name), (on) => { if (on) map.layers.add(name); else map.layers.delete(name); keep('layers', [...map.layers].join('.')); map.redraw(); });
  panel.group('Aller à', false);
  const jumps = el('div', { className: 'row' }, button('Tout', () => map.fit()));
  for (const p of spec.places.filter((p) => ['capital', 'city', 'home'].includes(p.kind))) jumps.append(button(p.name, () => { map.x = p.x; map.z = p.z; map.u = Math.max(1.2, (p.radius * 3.2) / map.root.clientHeight); map.all(); map.moved(); }));
  panel.put(jumps);
  panel.keys([['Ctrl Z', 'annuler'], ['Suppr', 'retirer le point choisi'], ['Échap', 'lâcher']]);

  const go = (p: Point) => { location.href = `?territory-lab&world=${id}&visit=${Math.round(p.x)},${Math.round(p.z)}&mode=${visitMode}`; };

  // ── what is drawn over the sheet ──
  map.decorate = (u) => {
    const parts: string[] = [], chosen = current();
    if (tool === 'move') for (const t of things()) {
      const on = t === chosen, color = on ? '#ffffff' : t.color;
      if (t.shape === 'point') {
        const [x, z] = placeOf(t);
        if (t.item.r) parts.push(`<circle cx="${x}" cy="${z}" r="${t.item.r}" fill="none" stroke="${color}" stroke-width="${u}" stroke-dasharray="${4 * u} ${4 * u}" stroke-opacity=".7"/>`);
        parts.push(`<circle cx="${x}" cy="${z}" r="${(on ? 8 : t.kind === 'level' ? 3 : 6) * u}" fill="${t.kind === 'level' ? color : 'none'}" stroke="${t.kind === 'level' ? '#181c20' : color}" stroke-width="${(on ? 2.6 : 1.3) * u}"/>`);
        if (t.kind === 'level') parts.push(`<text x="${x + 6 * u}" y="${z + 3.5 * u}" font-size="${10 * u}" class="wm-name">${t.item[2]}</text>`);
      } else {
        const d = `M${t.item.points.map((p: number[]) => `${p[0]} ${p[1]}`).join('L')}${t.shape === 'area' ? 'Z' : ''}`;
        // The line as it was drawn by hand, under the smooth one of the sheet: its points are what one takes hold of.
        parts.push(`<path d="${d}" fill="none" stroke="${on ? '#ffffff' : '#181c20'}" stroke-width="${(on ? 2.6 : 1) * u}" stroke-opacity="${on ? 1 : 0.55}" ${on ? '' : `stroke-dasharray="${5 * u} ${4 * u}"`} stroke-linejoin="round"/>`);
        if (on) t.item.points.forEach((p: number[], k: number) => parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${(k === vertex ? 6.5 : 4.6) * u}" fill="${k === vertex ? '#e8b23a' : '#ffffff'}" stroke="#181c20" stroke-width="${1.2 * u}"/>`));
        else for (const p of t.item.points) parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${2.6 * u}" fill="${color}" stroke="#181c20" stroke-width="${0.8 * u}"/>`);
      }
    }
    if (tool === 'measure' && trace.length) parts.push(`<path d="M${trace.map((p) => `${p.x} ${p.z}`).join('L')}" fill="none" stroke="#ffffff" stroke-width="${2.4 * u}" stroke-dasharray="${7 * u} ${4 * u}"/>`, ...trace.map((p) => `<circle cx="${p.x}" cy="${p.z}" r="${4 * u}" fill="#e8b23a" stroke="#181c20" stroke-width="${u}"/>`));
    if (tool === 'trip' && trip) {
      if (trip.found) parts.push(`<path d="M${net().path(trip.found).map((p) => `${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join('L')}" fill="none" stroke="#3fd0ff" stroke-width="${5 * u}" stroke-opacity=".8" stroke-linecap="round" stroke-linejoin="round"/>`);
      for (const p of [trip.from, trip.to]) if (p) parts.push(`<circle cx="${p.x}" cy="${p.z}" r="${6 * u}" fill="#3fd0ff" stroke="#181c20" stroke-width="${1.4 * u}"/>`);
    }
    return parts.join('');
  };

  // ── the gestures ──
  let held: { thing: Thing; point: number; before: string } | null = null;
  const hit = (at: Point): Thing | null => {
    let best: Thing | null = null, least = Infinity;
    for (const t of things()) {
      const gap = t.shape === 'point' ? Math.hypot(at.x - placeOf(t)[0], at.z - placeOf(t)[1]) / map.u - 5 : toLine(t.item.points, at, t.shape === 'area').gap / map.u;
      if (gap < 7 && gap < least - (t.shape === 'point' ? 0 : 3)) { least = gap; best = t; }
    }
    return best;
  };
  const create = (kind: string, at: Point) => {
    const x = snap(at.x), z = snap(at.z), n = Date.now().toString(36).slice(-4), around = (rx: number, rz: number) => Array.from({ length: 8 }, (_, k) => [Math.round(x + rx * Math.cos((k / 8) * 2 * Math.PI)), Math.round(z + rz * Math.sin((k / 8) * 2 * Math.PI))]), span = Math.max(200, Math.round(120 * map.u)), y = Math.round(world.height(x, z));
    const made: Record<string, () => [Item[], Item]> = {
      place: () => [spec.places, { id: `lieu-${n}`, name: 'Nouveau lieu', kind: 'village', x, z, radius: 150, about: '' }], road: () => [spec.roads, { id: `route-${n}`, name: 'Nouvelle route', kind: 'track', state: 'worn', points: [[x, z], [x + span, z]] }],
      level: () => [spec.relief.levels, [x, z, y, 2500]], mesa: () => [spec.relief.mesas, { id: `rocher-${n}`, name: 'Rocher', x, z, r: 250, h: 80 }], dune: () => [spec.relief.dunes, { id: `dunes-${n}`, x, z, r: 1500, rise: 40 }],
      plateau: () => [spec.relief.plateaus, { id: `plateau-${n}`, name: 'Plateau', rise: 60, jag: 120, points: around(span, 0.7 * span) }], basin: () => [spec.relief.basins, { id: `lac-${n}`, name: 'Lac sec', kind: 'pan', level: y, floor: y - 1.5, shore: 200, points: around(span, 0.7 * span) }],
      canyon: () => [spec.relief.canyons, { id: `canyon-${n}`, name: 'Canyon', sheer: 0.9, points: [[x, z, y - 40, 40], [x + span, z, y - 50, 40]] }], ridge: () => [spec.relief.ridges, { id: `crete-${n}`, name: 'Crête', half: 600, points: [[x, z, 50], [x + span, z, 50]] }],
      river: () => [spec.water.rivers, { id: `riviere-${n}`, name: 'Rivière', state: 'dry', points: [[x, z], [x + span, z]] }], spring: () => [spec.water.springs, { id: `source-${n}`, name: 'Source', x, z, state: 'dry' }],
      conduit: () => [spec.network.conduits, { id: `conduite-${n}`, name: 'Conduite', kind: 'pipe', state: 'dry', points: [[x, z], [x + span, z]] }], work: () => [spec.network.works, { id: `ouvrage-${n}`, name: 'Ouvrage', kind: 'pump', x, z }],
      blight: () => [spec.blight, { id: `zone-${n}`, name: 'Zone corrompue', strength: 0.5, points: around(span, 0.7 * span) }], region: () => [spec.regions, { id: `region-${n}`, name: 'Région', desert: 'mojave', points: around(2 * span, 1.4 * span) }], limit: () => [spec.limits, { id: `limite-${n}`, name: 'Limite', kind: 'rampart', points: [[x, z], [x + span, z]] }],
    };
    edit(() => { const [into, item] = made[kind](); into.push(item); selected = { kind, index: into.length - 1 }; });
    vertex = -1; inspect(); note.hidden = true;
  };
  map.down = (at) => {
    if (adding || tool !== 'move') return false;
    const chosen = current();
    // A point of the line already chosen comes before anything else under the finger.
    if (chosen && chosen.shape !== 'point') { const k = chosen.item.points.findIndex((p: number[]) => Math.hypot(p[0] - at.x, p[1] - at.z) < 9 * map.u); if (k >= 0) { vertex = k; held = { thing: chosen, point: k, before: JSON.stringify(spec) }; inspect(); map.remark(); return true; } }
    const t = hit(at);
    if (!t) return false;
    selected = { kind: t.kind, index: t.list.indexOf(t.item) }; vertex = -1;
    inspect(); map.remark();
    if (t.shape !== 'point') return false;
    held = { thing: t, point: -1, before: JSON.stringify(spec) };
    return true;
  };
  let dragged = false;
  map.drag = (at) => {
    if (!held) return;
    const { thing, point } = held, x = snap(at.x), z = snap(at.z);
    dragged = true;
    if (point >= 0) { thing.item.points[point][0] = x; thing.item.points[point][1] = z; } else if (thing.kind === 'level') { thing.item[0] = x; thing.item[1] = z; } else { thing.item.x = x; thing.item.z = z; }
    map.remark();
  };
  map.up = (at, _event, moved) => {
    if (held) { const { before } = held; held = null; if (dragged) { dragged = false; changed(before); inspect(); } return; }
    if (moved) return;
    if (adding) { const kind = adding; adding = null; aim(); create(kind, at); return; }
    if (tool === 'measure') { trace.push(at); result(); map.remark(); } else if (tool === 'trip') { if (!trip || trip.to) trip = { from: at, to: null, found: null }; else { trip.to = at; trip.found = net().between(trip.from.x, trip.from.z, at.x, at.z, 2500); } result(); map.remark(); } else if (tool === 'visit') go(at); else if (!hit(at)) { selected = null; vertex = -1; inspect(); map.remark(); }
  };
  map.twice = (at) => {
    if (tool === 'measure') { trace = []; result(); map.remark(); return; }
    const t = current();
    if (tool !== 'move' || !t || t.shape === 'point') return;
    const { gap, after } = toLine(t.item.points, at, t.shape === 'area');
    if (gap > 9 * map.u) return;
    edit(() => { const a = t.item.points[after], b = t.item.points[(after + 1) % t.item.points.length], extra = a.slice(2).map((v: number, k: number) => Math.round((v + b[k + 2]) / 2)); t.item.points.splice(after + 1, 0, [snap(at.x), snap(at.z), ...extra]); });
    vertex = after + 1; inspect(); map.remark();
  };
  map.hover = (at) => {
    const h = world.height(at.x, at.z), d = Math.max(2, map.u), slope = Math.hypot(world.height(at.x + d, at.z) - world.height(at.x - d, at.z), world.height(at.x, at.z + d) - world.height(at.x, at.z - d)) / (2 * d);
    read.textContent = `${Math.round(at.x)}, ${Math.round(at.z)} · ${Math.round(h)} m · pente ${Math.round(slope * 100)} % · ${world.regionAt(at.x, at.z)?.name ?? '—'}`;
  };
  map.moved = () => { keep('x', Math.round(map.x)); keep('z', Math.round(map.z)); keep('u', map.u.toFixed(2)); };
  addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') { event.preventDefault(); swap(event.shiftKey ? redo : undo, event.shiftKey ? undo : redo); } else if ((event.ctrlKey || event.metaKey) && event.code === 'KeyY') { event.preventDefault(); swap(redo, undo); } else if (event.code === 'Escape') { adding = null; selected = null; vertex = -1; trace = []; trip = null; note.hidden = true; aim(); inspect(); result(); map.remark(); } else if (event.code === 'Delete' || event.code === 'Backspace') {
      const t = current();
      if (t && t.shape !== 'point' && vertex >= 0 && t.item.points.length > (t.shape === 'area' ? 3 : 2)) { edit(() => { t.item.points.splice(vertex, 1); }); vertex = -1; inspect(); map.remark(); }
    }
  });

  state(); summary(); inspect(); result(); aim();
  const u = askedNumber('u', 0);
  if (u) { map.x = askedNumber('x', 0); map.z = askedNumber('z', 0); map.u = u; map.all(); } else map.fit();
  (window as unknown as { __lab: object }).__lab = { map, get world() { return world; }, get spec() { return spec; }, net };
}
