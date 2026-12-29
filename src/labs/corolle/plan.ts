import '../territory/territory.css';
import '../town/town.css';
import { type Built, type City, type District, GROUNDS, SHEET_ACCESS, SHEET_AGE, SHEET_HOUSES, SHEET_KIND, SHEET_LAYERS, SHEET_STATE, SHEET_STREETS, SHEET_WHO, type Who, WHO_NAME, World, type WorldSpec, citySection, inside, sheetStyle, townSheet } from '../../world';
import { MapView, type Point } from '../territory/map';
import { Panel, asked, askedNumber, keep } from '../ui';
import { DRIVE, PACE, PLANS, dropView, keptViews, visitLink } from './plans';

/**
 * THE PLAN OF LA COROLLE, AS A TOOL. The town over its relief with every layer one may want (quarters, blocks, water,
 * walls, ages), tinted by what one asks (use, state, access, height, age; who passes, how wide). One picks a block and
 * reads what it is made of, asks the way and the time between two places on foot, at a run or at the wheel, cuts the
 * town across, goes down into a street; and one opens the other plans to weigh them with the same eyes.
 */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] => { const one = Object.assign(document.createElement(tag), props); one.append(...children); return one; };
const metres = (m: number): string => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2).replace('.', ',')} km`);
const clock = (s: number): string => (s < 90 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')}`);
const STATE: Record<string, string> = { lived: 'habité', empty: 'vide', ruin: 'en ruine', sealed: 'condamné', works: 'ouvrage' };
const ACCESS: Record<string, string> = { drive: 'en voiture jusqu’à la porte', park: 'en voiture, puis quelques pas', walk: 'à pied', service: 'par le service', pete: 'par Pete seul', sealed: 'condamné', none: 'aucun' };
const KIND: Record<string, string> = { road: 'boulevards et routes', street: 'rues', lane: 'ruelles et chemins', stair: 'escaliers', ramp: 'rampes', bridge: 'ponts', catwalk: 'canaux et toits de Pete', footbridge: 'passerelles' };
const FIELDS: [keyof District, string][] = [['role', 'Rôle'], ['story', 'Histoire'], ['shape', 'Forme'], ['density', 'Densité'], ['people', 'Habitants'], ['built', 'Bâti'], ['works', 'Ouvrages'], ['access', 'Accès'], ['finds', 'À trouver'], ['soul', 'Caractère']];

export function open(spec: WorldSpec, city: City, id: string): void {
  const world = new World(spec, [city.patch]);
  city.settle(world);
  const { plan } = city, report = city.report(), map = new MapView(world), panel = new Panel(plan.name), read = el('div', { className: 'land-read' }), card = el('div', { className: 'town-card', hidden: true }), cut = el('div', { className: 'town-cut', hidden: true });
  document.body.append(map.root, read, card, cut);
  let houses = asked('houses', 'kind'), streets = asked('streets', 'plain'), tool = asked('tool', 'look'), who = asked('who', 'foot') as Who, age = askedNumber('age', 7), route: number[] | undefined, block: number | undefined, picked: number[] = [], ends: Point[] = [];
  const ages = plan.ages ?? [], layers = new Set(SHEET_LAYERS.filter(([name, , on]) => asked(`layer-${name}`, on ? '1' : '0') === '1').map(([name]) => name));
  map.layers = new Set();
  map.ground = asked('ground', 'relief');
  map.over = (u) => sheetStyle(u) + townSheet(city, { layers, houses, streets, age: ages.length && age < ages.length ? age : undefined, spec, route, block, sightNames: u < 0.9 })(u);
  map.decorate = (u) => ends.map((p, k) => `<circle cx="${p.x}" cy="${p.z}" r="${5 * u}" fill="${k ? '#ff7a59' : '#3fd0ff'}" stroke="#181c20" stroke-width="${1.4 * u}"/>`).join('') + (ends.length === 2 && tool === 'cut' ? `<path d="M${ends[0].x} ${ends[0].z}L${ends[1].x} ${ends[1].z}" stroke="#181c20" stroke-width="${2 * u}" stroke-dasharray="${6 * u} ${4 * u}"/>` : '');
  const show = (title: string, rows: [string, string][], text = '', go?: [number, number]) => {
    card.hidden = false;
    card.replaceChildren(el('h2', {}, title), ...(text ? [el('div', {}, text)] : []), el('dl', {}, ...rows.filter(([, value]) => value).flatMap(([name, value]) => [el('dt', {}, name), el('dd', {}, value)])), ...(go ? [el('button', { type: 'button', onclick: () => { location.href = visitLink(id, go[0], go[1], 'walk'); } }, 'Y aller à pied')] : []));
  };
  const nodeNear = (p: Point) => { let best = 0, least = Infinity; for (const node of city.nodes) { const d = Math.hypot(node.x - p.x, node.z - p.z); if (d < least) { least = d; best = node.id; } } return best; };
  const districtName = (key?: string) => plan.districts.find((d) => d.id === key)?.name ?? '';
  const house = (b: Built) => show(b.name ?? b.kind, [['Usage', b.kind], ['État', `${STATE[b.state] ?? b.state}${b.why ? ` · ${b.why}` : ''}`], ['Quartier', districtName(b.district)], ['Époque', ages[(b.age ?? 0) - 1]?.name ?? ''], ['Emprise', `${b.w.toFixed(0)} × ${b.d.toFixed(0)} m, ${b.h.toFixed(0)} m de haut`], ['Seuil', `${b.y.toFixed(1)} m`], ['Accès', ACCESS[b.access] ?? b.access], ['De la rue à la porte', b.gap ? `${b.gap.toFixed(1)} m` : '']], '', [b.doorAt[0], b.doorAt[1]]);
  const district = (d: District) => { const homes = city.buildings.filter((b) => b.district === d.id), blocks = city.blocks.filter((b) => b.district === d.id); show(d.name, [...FIELDS.map(([key, name]) => [name, String(d[key] ?? '')] as [string, string]), ['Époque', ages[(d.age ?? 0) - 1]?.name ?? ''], ['Bâtiments', `${homes.length}, dont ${homes.filter((b) => b.state === 'lived').length} habités`], ['Îlots', blocks.length ? `${blocks.length}, ${Math.round(blocks.reduce((sum, b) => sum + b.area, 0) / blocks.length)} m² en moyenne` : '']]); };
  const blockCard = (index: number) => {
    const b = city.blocks[index], homes = city.buildings.filter((one) => inside(b.points, one.x, one.z)), kinds: Record<string, number> = {}, sides: Record<string, number> = {};
    for (const one of homes) kinds[one.kind] = (kinds[one.kind] ?? 0) + 1;
    let round = 0;
    for (const side of b.sides) { const edge = city.edges[side.edge]; round += edge.length; const name = edge.way?.name ?? (edge.who === 'car' ? 'ruelle carrossable' : 'venelle'); sides[name] = (sides[name] ?? 0) + edge.length; }
    const inner = plan.ways.filter((way) => way.yard && inside(b.points, way.points[0][0], way.points[0][1])).length, built = homes.reduce((sum, one) => sum + one.w * one.d, 0);
    show(`Îlot ${b.id}`, [['Quartier', districtName(b.district)], ['Surface', `${Math.round(b.area)} m²`], ['Tour', `${metres(round)}, ${b.sides.length} côtés`], ['Au plus étroit', `${Math.round(b.girth)} m`], ['Bordé par', Object.entries(sides).sort((a, c) => c[1] - a[1]).map(([name, m]) => `${name} (${Math.round(m)} m)`).join(', ')], ['Bâti', `${homes.length} bâtiments, ${Math.round((100 * built) / b.area)} % du sol`], ['Dont', Object.entries(kinds).sort((a, c) => c[1] - a[1]).map(([kind, n]) => `${n} ${kind}`).join(', ')], ['Habités', String(homes.filter((one) => one.state === 'lived').length)], ['Passages vers le cœur', inner ? String(inner) : 'aucun']], '', [b.x, b.z]);
  };

  panel.group('Plan');
  panel.choice({ key: 'plan', label: 'Plan', value: id, options: PLANS, change: (value) => { location.href = `?corolle-lab&plan=${value}`; } });
  panel.choice({ key: 'ground', label: 'Sol', value: map.ground, options: GROUNDS.filter(([name]) => name !== 'biomes'), change: (value) => { map.ground = value; map.all(); } });
  panel.choice({ key: 'houses', label: 'Bâtiments', value: houses, options: SHEET_HOUSES, change: (value) => { houses = value; legend(); map.redraw(); } });
  panel.choice({ key: 'streets', label: 'Voies', value: streets, options: SHEET_STREETS, change: (value) => { streets = value; legend(); map.redraw(); } });
  const era = panel.facts();
  if (ages.length) panel.slide({ key: 'age', label: 'Époque', min: 1, max: ages.length, step: 1, value: age, change: (value) => { age = value; told(); map.redraw(); } });
  const told = () => { const one = ages[age - 1]; era.textContent = one ? `${one.name}${one.ago ? ` · ${one.ago}` : ''}\n${one.about}` : ''; };
  told();
  const key = el('div', { className: 'key' });
  panel.put(key);
  const legend = () => {
    const rows: [string, string][] = houses === 'state' ? Object.entries(SHEET_STATE).map(([k, tint]) => [tint, STATE[k]]) : houses === 'access' ? Object.entries(SHEET_ACCESS).map(([k, tint]) => [tint, ACCESS[k]]) : houses === 'age' ? ages.map((one, k) => [SHEET_AGE[k + 1], one.name]) : houses === 'kind' ? ['adobe', 'house', 'arcade', 'villa', 'shack', 'workshop', 'farm', 'tank'].map((k) => [SHEET_KIND[k], k]) : [];
    if (streets === 'who') rows.push(...(['car', 'foot', 'pete'] as const).map((k): [string, string] => [SHEET_WHO[k], WHO_NAME[k]]));
    if (streets === 'kind') rows.push(['#b23a3a', 'Boulevard, route : 10 m et plus'], ['#e2a53b', 'Rue : 6 m'], ['#f4e3b0', 'Ruelle carrossable : 4 m'], ['#8fb4cf', 'Venelle, escalier : à pied']);
    key.replaceChildren(...rows.flatMap(([tint, label]) => [el('i', { style: `background:${tint}` } as never), el('span', {}, label)]));
  };
  legend();

  panel.group('Outil');
  panel.choice({ key: 'tool', label: 'Outil', value: tool, options: [['look', 'Lire'], ['block', 'Îlot'], ['route', 'Trajet'], ['cut', 'Coupe'], ['visit', 'Visiter']], change: (value) => { tool = value; ends = []; route = undefined; block = undefined; picked = []; cut.hidden = true; map.root.classList.toggle('aim', tool !== 'look'); said.textContent = hint(); map.redraw(); } });
  panel.choice({ key: 'who', label: 'Trajet', value: who, options: [['foot', 'À pied'], ['car', 'En voiture'], ['pete', 'Pete']], change: (value) => { who = value as Who; } });
  const said = panel.facts(), hint = () => ({ look: 'Un bâtiment ou un quartier.', block: 'Un îlot : ce qui le borde, ce qu’il porte.', route: 'Deux points : la distance et le temps.', cut: 'Deux points : la ville en coupe.', visit: 'Un point : y descendre à pied.' })[tool] ?? '';
  said.textContent = hint();
  map.root.classList.toggle('aim', tool !== 'look');

  panel.group('Aller voir');
  const places = el('div', { className: 'row' });
  for (const sight of plan.sights) places.append(el('button', { type: 'button', title: sight.about, onclick: () => { location.href = visitLink(id, sight.x, sight.z, 'walk', sight.y); } }, sight.name));
  for (const gate of plan.gates) places.append(el('button', { type: 'button', onclick: () => { location.href = visitLink(id, gate.x, gate.z, gate.who === 'car' ? 'drive' : 'walk'); } }, gate.name));
  places.append(el('button', { type: 'button', onclick: () => { location.href = visitLink(id, plan.x, plan.z, 'orbit'); } }, 'D’en haut'));
  panel.put(places);
  const views = el('div', { className: 'row' });
  const listViews = () => views.replaceChildren(...keptViews(id).map((view, k) => el('button', { type: 'button', title: 'Clic droit : oublier', onclick: () => { location.href = visitLink(id, view.x, view.z, view.mode, view.y, view.heading); }, oncontextmenu: (event: MouseEvent) => { event.preventDefault(); dropView(id, k); listViews(); } }, view.name)));
  listViews();
  panel.put(views);

  panel.group('Chiffres');
  const sizes = city.blocks.map((b) => b.area).sort((a, b) => a - b), built = plan.districts.filter((d) => d.id !== 'les-confins').flatMap((d) => d.points), xs = built.map((p) => p[0]), zs = built.map((p) => p[1]);
  panel.facts().textContent = [
    `${report.buildings} bâtiments, ${report.lived} habités`,
    `${report.nodes} carrefours, ${report.edges} tronçons, ${report.loops} boucles`,
    `${city.blocks.length} îlots, ${sizes.length ? Math.round(sizes[sizes.length >> 1]) : 0} m² en médiane`,
    built.length ? `${metres(Math.max(...xs) - Math.min(...xs))} d’est en ouest, ${metres(Math.max(...zs) - Math.min(...zs))} du nord au sud` : '',
    `${metres(Object.values(report.lengths).reduce((sum, m) => sum + m, 0))} de voies`,
    Object.entries(report.lengths).sort((a, b) => b[1] - a[1]).map(([kind, m]) => `${KIND[kind] ?? kind} ${metres(m)}`).join(' · '),
    `Portes : ${report.reach.car} en voiture, ${report.reach.foot} à pied seulement, ${report.reach.none} par personne`,
  ].filter(Boolean).join('\n');

  panel.group('Quartiers');
  const quarters = el('div', { className: 'row' });
  for (const d of plan.districts) quarters.append(el('button', { type: 'button', onclick: () => { district(d); let x = 0, z = 0; for (const p of d.points) { x += p[0]; z += p[1]; } if (d.id !== 'les-confins') { map.x = x / d.points.length; map.z = z / d.points.length; map.u = Math.min(map.u, 0.7); map.all(); } } }, d.name));
  panel.put(quarters);

  panel.group(`Fautes du plan (${report.faults.length})`, false);
  const faults = el('div', { className: 'faults' });
  for (const fault of report.faults) faults.append(el('button', { type: 'button', onclick: () => { map.x = fault.x; map.z = fault.z; map.u = 0.3; map.all(); } }, fault.text));
  if (!report.faults.length) faults.append('Aucune.');
  panel.put(faults);

  panel.group('Calques', false);
  for (const [name, label, on] of SHEET_LAYERS) panel.toggle(`layer-${name}`, label, asked(`layer-${name}`, on ? '1' : '0') === '1', (shown) => { if (shown) layers.add(name); else layers.delete(name); map.redraw(); });

  map.hover = (at) => { const d = plan.districts.filter((one) => one.id !== 'les-confins' && inside(one.points, at.x, at.z))[0]; read.textContent = `${Math.round(at.x - plan.x)} E, ${Math.round(at.z - plan.z)} S · ${Math.round(world.height(at.x, at.z))} m${d ? ` · ${d.name}` : ''}`; };
  map.up = (at, _event, moved) => {
    if (moved) return;
    if (tool === 'visit') { location.href = visitLink(id, at.x, at.z, 'walk'); return; }
    if (tool === 'block') {
      const found = city.blocks.map((b, k) => ({ b, k })).filter(({ b }) => inside(b.points, at.x, at.z)).sort((a, b) => a.b.area - b.b.area)[0];
      block = found?.k;
      if (found) blockCard(found.k); else card.hidden = true;
      map.redraw();
      return;
    }
    if (tool === 'look') {
      let best: Built | null = null, least = 12;
      for (const b of city.buildings) { const d = Math.hypot(b.x - at.x, b.z - at.z); if (d < Math.max(least, 0) && d < Math.max(b.w, b.d) / 2 + 3) { least = d; best = b; } }
      if (best) return house(best);
      const d = plan.districts.filter((one) => inside(one.points, at.x, at.z)).sort((a, b) => a.points.length - b.points.length)[0];
      if (d) district(d); else card.hidden = true;
      return;
    }
    if (ends.length === 2) { ends = []; route = undefined; picked = []; }
    ends.push(at);
    if (tool === 'route') {
      picked.push(nodeNear(at));
      if (picked.length === 2) {
        const way = city.route(picked[0], picked[1], who === 'pete' ? ['car', 'foot', 'staff', 'pete'] : who === 'car' ? ['car'] : ['car', 'foot']);
        route = way?.edges;
        if (!way) said.textContent = `Aucun chemin ${WHO_NAME[who].toLowerCase()} entre ces deux points.`;
        else {
          let up = 0, wheel = 0; const by: Record<string, number> = {};
          for (const e of way.edges) { const edge = city.edges[e], rise = Math.abs(edge.line[edge.line.length - 1][2] - edge.line[0][2]); up += rise; by[edge.kind] = (by[edge.kind] ?? 0) + edge.length; wheel += edge.length / (DRIVE[edge.kind] ?? 5); }
          const crow = Math.hypot(city.nodes[picked[1]].x - city.nodes[picked[0]].x, city.nodes[picked[1]].z - city.nodes[picked[0]].z);
          said.textContent = [`${metres(way.length)} par les rues, ${metres(crow)} à vol d’oiseau (détour × ${(way.length / Math.max(1, crow)).toFixed(2).replace('.', ',')})`, who === 'car' ? `Au volant, à l’allure d’une ville : ${clock(wheel)}` : `Au pas ${clock(way.length / PACE.walk)} · en courant ${clock(way.length / PACE.run)} · au sprint ${clock(way.length / PACE.sprint)}`, `${Math.round(up)} m montés ou descendus`, Object.entries(by).sort((a, b) => b[1] - a[1]).map(([kind, m]) => `${KIND[kind] ?? kind} ${metres(m)}`).join(' · ')].join('\n');
        }
      } else said.textContent = 'Un second point.';
      map.redraw();
    } else if (tool === 'cut') {
      if (ends.length === 2) { cut.hidden = false; cut.innerHTML = citySection(city, world.height.bind(world), [ends[0].x, ends[0].z], [ends[1].x, ends[1].z], 1500, plan.name); }
      map.remark();
    }
  };
  addEventListener('keydown', (event) => { if (event.key === 'Escape') { card.hidden = true; cut.hidden = true; ends = []; route = undefined; block = undefined; picked = []; map.redraw(); } });
  map.moved = () => { keep('x', Math.round(map.x)); keep('z', Math.round(map.z)); keep('u', Math.round(map.u * 100) / 100); };

  const x = askedNumber('x', NaN);
  if (!Number.isNaN(x)) { map.x = x; map.z = askedNumber('z', plan.z); map.u = askedNumber('u', 1.2); map.all(); }
  else map.look(built.length ? { x0: Math.min(...xs) - 120, z0: Math.min(...zs) - 120, x1: Math.max(...xs) + 120, z1: Math.max(...zs) + 120 } : { x0: plan.x - plan.radius, z0: plan.z - plan.radius, x1: plan.x + plan.radius, z1: plan.z + plan.radius });
  (window as unknown as { __lab: object }).__lab = { map, world, city, report };
}
