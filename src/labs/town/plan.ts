import '../territory/territory.css';
import './town.css';
import { CITY_LAYERS, CITY_VIEWS, type Built, type City, type District, type Who, WHO_NAME, World, type WorldSpec, cityKey, cityOverlay, citySection, inside } from '../../world';
import { MapView, type Point } from '../territory/map';
import { Panel, asked, askedNumber, keep } from '../ui';

/**
 * THE PLAN OF A TOWN. Its ground, its ways and its houses from above, read three ways: what the town is, who may go
 * where, who reaches each door. One asks a way on foot between two places, cuts the town across, reads a district, and
 * goes down into any street to see it standing.
 */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] => { const one = Object.assign(document.createElement(tag), props); one.append(...children); return one; };
const metres = (m: number): string => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2).replace('.', ',')} km`);
const KIND: Record<string, string> = { street: 'rues', stair: 'escaliers', road: 'routes', ramp: 'rampes', lane: 'ruelles', footbridge: 'passerelles', bridge: 'ponts', incline: 'funiculaires', lift: 'ascenseurs', spiral: 'escaliers en vis', catwalk: 'chemins de ronde', ladder: 'échelles', glide: 'planés', grapple: 'grappin', gallery: 'galeries', tunnel: 'tunnels', hoist: 'monte-charges', climb: 'escalade', jump: 'sauts' };
const STATE: Record<string, string> = { lived: 'habité', empty: 'vide', ruin: 'en ruine', sealed: 'condamné', works: 'ouvrage' };
const FIELDS: [keyof District, string][] = [['role', 'Rôle'], ['story', 'Histoire'], ['shape', 'Forme'], ['density', 'Densité'], ['people', 'Habitants'], ['built', 'Bâti'], ['works', 'Ouvrages'], ['access', 'Accès'], ['finds', 'À trouver'], ['soul', 'Caractère']];

export function open(spec: WorldSpec, city: City, id: string): void {
  const world = new World(spec, [city.patch]);
  city.settle(world);
  const { plan } = city, report = city.report(), map = new MapView(world), panel = new Panel(plan.name), read = el('div', { className: 'land-read' }), card = el('div', { className: 'town-card', hidden: true }), cut = el('div', { className: 'town-cut', hidden: true });
  document.body.append(map.root, read, card, cut);
  let view = asked('view', 'plan'), tool = asked('tool', 'look'), who = asked('who', 'foot') as Who, route: number[] | undefined, picked: number[] = [], ends: Point[] = [];
  const layers = new Set(CITY_LAYERS.filter(([, , on]) => on).map(([name]) => name));
  map.layers = new Set();
  map.over = (u) => cityOverlay(city, { view, layers, route }, u);
  map.decorate = (u) => ends.map((p, k) => `<circle cx="${p.x}" cy="${p.z}" r="${5 * u}" fill="${k ? '#ff7a59' : '#3fd0ff'}" stroke="#181c20" stroke-width="${1.4 * u}"/>`).join('') + (ends.length === 2 && tool === 'cut' ? `<path d="M${ends[0].x} ${ends[0].z}L${ends[1].x} ${ends[1].z}" stroke="#181c20" stroke-width="${1.6 * u}" stroke-dasharray="${6 * u} ${4 * u}"/>` : '');
  const show = (title: string, rows: [string, string][], text = '') => {
    card.hidden = false;
    card.replaceChildren(el('h2', {}, title), ...(text ? [el('div', {}, text)] : []), el('dl', {}, ...rows.filter(([, value]) => value).flatMap(([name, value]) => [el('dt', {}, name), el('dd', {}, value)])));
  };
  const nodeNear = (p: Point) => { let best = 0, least = Infinity; for (const node of city.nodes) { const d = Math.hypot(node.x - p.x, node.z - p.z); if (d < least) { least = d; best = node.id; } } return best; };
  const house = (b: Built) => show(b.name ?? ({ house: 'Maison', workshop: 'Atelier', dug: 'Maison creusée', shed: 'Remise', mill: 'Moulin', villa: 'Villa', inn: 'Auberge', nest: 'Logis suspendu', 'bridge-house': 'Maison du pont' }[b.kind] ?? b.kind), [['État', STATE[b.state] ?? b.state], ['Quartier', plan.districts.find((d) => d.id === b.district)?.name ?? ''], ['Porte atteinte', WHO_NAME[b.reach].toLowerCase()], ['D’une entrée de ville', Number.isFinite(b.far) ? `${metres(b.far)} à pied` : ''], ['D’une montée', Number.isFinite(b.climb) ? metres(b.climb) : ''], ['Pied', `${Math.round(b.y)} m`], ['Pourquoi', b.why ?? '']], b.about ?? '');
  const district = (d: District) => { const homes = city.buildings.filter((b) => b.district === d.id); show(d.name, [...FIELDS.map(([key, name]) => [name, String(d[key] ?? '')] as [string, string]), ['Bâtiments', `${homes.length}, dont ${homes.filter((b) => b.state === 'lived').length} habités`]]); };

  panel.group('Plan');
  panel.choice({ key: 'view', label: 'Lecture', value: view, options: CITY_VIEWS, change: (value) => { view = value; legend(); map.redraw(); } });
  const key = el('div', { className: 'key' });
  panel.put(key);
  const legend = () => key.replaceChildren(...cityKey(view).flatMap(([tint, label]) => [el('i', { style: `background:${tint}` } as never), el('span', {}, label)]));
  legend();
  panel.choice({ key: 'tool', label: 'Outil', value: tool, options: [['look', 'Lire'], ['route', 'Trajet'], ['cut', 'Coupe'], ['visit', 'Visiter']], change: (value) => { tool = value; ends = []; route = undefined; picked = []; cut.hidden = true; map.root.classList.toggle('aim', tool !== 'look'); told.textContent = ''; map.redraw(); } });
  panel.choice({ key: 'who', label: 'Trajet', value: who, options: [['foot', 'À pied'], ['car', 'En voiture'], ['pete', 'Pete']], change: (value) => { who = value as Who; } });
  const told = panel.facts();
  map.root.classList.toggle('aim', tool !== 'look');
  const visit = (x: number, z: number, mode: string, y?: number) => { location.href = `?town-lab&city=${id}&visit=${Math.round(x)},${Math.round(z)}${y === undefined ? '' : `,${Math.round(y * 10) / 10}`}&mode=${mode}`; };

  panel.group('Aller voir');
  const places = el('div', { className: 'row' });
  for (const sight of plan.sights) places.append(el('button', { type: 'button', onclick: () => visit(sight.x, sight.z, 'walk', sight.y) }, sight.name));
  for (const gate of plan.gates) places.append(el('button', { type: 'button', onclick: () => visit(gate.x, gate.z, gate.who === 'car' ? 'drive' : 'walk') }, gate.name));
  panel.put(places);

  panel.group('Chiffres');
  panel.facts().textContent = [
    `${report.buildings} bâtiments, ${report.lived} habités`,
    `Portes atteintes : ${report.reach.car} en voiture, ${report.reach.foot} à pied seulement, ${report.reach.pete} par Pete seul, ${report.reach.none} par personne`,
    `${metres(Object.values(report.lengths).reduce((sum, m) => sum + m, 0))} de chemins, ${report.loops} boucles`,
    Object.entries(report.lengths).sort((a, b) => b[1] - a[1]).map(([kind, m]) => `${KIND[kind] ?? kind} ${metres(m)}`).join(' · '),
    `D’une porte à une montée : ${metres(report.climbMedian)} en médiane, ${metres(report.climbMax)} au pire`,
  ].join('\n');

  panel.group('Quartiers');
  const quarters = el('div', { className: 'row' });
  for (const d of plan.districts) quarters.append(el('button', { type: 'button', onclick: () => district(d) }, d.name));
  panel.put(quarters);

  panel.group('Niveaux', false);
  panel.facts().textContent = report.levels.map((level) => `${Math.round(level.y)} m · ${level.name} · ${level.doors} portes, ${level.ups} montées`).join('\n');

  panel.group(`Fautes du plan (${report.faults.length})`, report.faults.length > 0);
  const faults = el('div', { className: 'faults' });
  for (const fault of report.faults) faults.append(el('button', { type: 'button', onclick: () => { map.x = fault.x; map.z = fault.z; map.u = 0.4; map.all(); } }, fault.text));
  if (!report.faults.length) faults.append('Aucune : chaque porte habitée a son chemin.');
  panel.put(faults);

  panel.group('Calques', false);
  for (const [name, label, on] of CITY_LAYERS) panel.toggle(`layer-${name}`, label, asked(`layer-${name}`, on ? '1' : '0') === '1', (shown) => { if (shown) layers.add(name); else layers.delete(name); map.redraw(); });
  for (const [name, , on] of CITY_LAYERS) if ((asked(`layer-${name}`, on ? '1' : '0') === '1') !== layers.has(name)) { if (layers.has(name)) layers.delete(name); else layers.add(name); }

  map.hover = (at) => { read.textContent = `${Math.round(at.x)}, ${Math.round(at.z)} · ${Math.round(world.height(at.x, at.z))} m`; };
  map.up = (at, _event, moved) => {
    if (moved) return;
    if (tool === 'visit') return visit(at.x, at.z, 'walk');
    if (tool === 'look') {
      let best: Built | null = null, least = 14;
      for (const b of city.buildings) { const d = Math.hypot(b.x - at.x, b.z - at.z); if (d < least) { least = d; best = b; } }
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
        if (!way) told.textContent = `Aucun chemin ${WHO_NAME[who].toLowerCase()} entre ces deux points.`;
        else {
          let up = 0, down = 0; const by: Record<string, number> = {};
          for (const e of way.edges) { const edge = city.edges[e], rise = edge.line[edge.line.length - 1][2] - edge.line[0][2]; if (rise > 0) up += rise; else down -= rise; by[edge.kind] = (by[edge.kind] ?? 0) + edge.length; }
          const climb = Math.abs(city.nodes[picked[1]].y - city.nodes[picked[0]].y);
          told.textContent = `${metres(way.length)} · ${Math.max(1, Math.round(way.length / 1.8 / 60))} min au pas, ${Math.max(1, Math.round(way.length / 4.2 / 60))} min en courant\n${Math.round(climb)} m de dénivelé\n${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([kind, m]) => `${KIND[kind] ?? kind} ${metres(m)}`).join(' · ')}`;
          void up; void down;
        }
      } else told.textContent = 'Un second point.';
      map.redraw();
    } else if (tool === 'cut') {
      if (ends.length === 2) { cut.hidden = false; cut.innerHTML = citySection(city, world.height, [ends[0].x, ends[0].z], [ends[1].x, ends[1].z], 1500, plan.name); }
      map.remark();
    }
  };
  addEventListener('keydown', (event) => { if (event.key === 'Escape') { card.hidden = true; cut.hidden = true; ends = []; route = undefined; picked = []; map.redraw(); } });
  map.moved = () => { keep('x', Math.round(map.x)); keep('z', Math.round(map.z)); keep('u', Math.round(map.u * 100) / 100); };

  const f = plan.frame, x = askedNumber('x', NaN);
  if (!Number.isNaN(x)) { map.x = x; map.z = askedNumber('z', plan.z); map.u = askedNumber('u', 1.2); map.all(); }
  else {
    // The whole of what is built, and no more: the corners of every district.
    const all = plan.districts.flatMap((d) => d.points), xs = all.map((p) => p[0]), zs = all.map((p) => p[1]);
    map.look(all.length ? { x0: Math.min(...xs) - 60, z0: Math.min(...zs) - 60, x1: Math.max(...xs) + 60, z1: Math.max(...zs) + 60 } : { x0: plan.x - plan.radius, z0: plan.z - plan.radius, x1: plan.x + plan.radius, z1: plan.z + plan.radius });
  }
  void f;
  (window as unknown as { __lab: object }).__lab = { map, world, city, report };
}
