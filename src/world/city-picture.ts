import type { Built, City, Edge, Who } from './city';

/**
 * The plan of a town as SVG, in metres of the world: laid over the picture of its ground. Three readings of the same
 * plan — the town itself (`plan`), who may go where (`ways`), and who can reach each door (`access`).
 */
export const CITY_VIEWS: [id: string, name: string][] = [['plan', 'La ville'], ['ways', 'Les circulations'], ['access', 'Les accès']];
export const CITY_LAYERS: [id: string, name: string, on: boolean][] = [['pads', 'Sols taillés', true], ['buildings', 'Bâtiments', true], ['ways', 'Chemins', true], ['lifts', 'Ascenseurs, funiculaires', true], ['spans', 'Ponts et passerelles', true], ['districts', 'Quartiers', true], ['gates', 'Portes de la ville', true], ['sights', 'Points d’intérêt', true], ['names', 'Noms des rues', false]];
export const WHO_NAME: Record<Who | 'none', string> = { car: 'En voiture', foot: 'À pied', staff: 'Accès de service', pete: 'Avec les outils de Pete', none: 'Aucun accès' };
export const WHO_TINT: Record<Who | 'none', string> = { car: '#ffffff', foot: '#ffb648', staff: '#c79bff', pete: '#3fe0a0', none: '#ff3b30' };
const STATE_TINT: Record<string, string> = { lived: '#f1dfb2', empty: '#b3a089', ruin: '#75675c', sealed: '#5c3a36', works: '#dba55c' };
/** What is not a house keeps its own colour on the plan. */
const KIND_TINT: Record<string, string> = { ship: '#9a5a41', 'ship-castle': '#e6dfcf', crane: '#55606a', lighthouse: '#ffffff', boat: '#8a755f', wagon: '#7a4a3a' };
const KIND_LINE: Record<string, [tint: string, wide: number, dash?: string]> = {
  road: ['#ffffff', 2.6], street: ['#fff1c9', 1.9], lane: ['#fff1c9', 1.1], ramp: ['#ffffff', 2.2, '5 2.5'], stair: ['#ff9a3c', 2.2, '1 1.2'], bridge: ['#ffffff', 3.2], footbridge: ['#8fdcff', 1.7], gallery: ['#fff1c9', 1.6, '3 1'], tunnel: ['#b9b9b9', 2, '4 2'],
  catwalk: ['#c79bff', 1.3], ladder: ['#c79bff', 1.3, '1 1'], grapple: ['#3fe0a0', 1.3, '1 2'], glide: ['#3fe0a0', 1.3, '5 3'], climb: ['#3fe0a0', 1.3, '1 1'], jump: ['#3fe0a0', 1.3, '2 2'],
  lift: ['#ff5fa8', 2.6, '2 1.6'], incline: ['#ff5fa8', 2.6, '2 1.6'], spiral: ['#ff5fa8', 2.6, '0.8 1'], hoist: ['#ff5fa8', 2.6, '2 1.6'],
};
const f = (n: number): string => (Math.round(n * 10) / 10).toString();
const path = (points: readonly (readonly number[])[], closed = false): string => `M${points.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}${closed ? 'Z' : ''}`;
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** From the bottom of the town to its top: dark earth, then pale stone. */
const levelTint = (y: number, low: number, high: number): string => { const t = Math.max(0, Math.min(1, (y - low) / (high - low || 1))), mix = (a: number, b: number) => Math.round(a + (b - a) * t); return `rgb(${mix(126, 250)} ${mix(84, 236)} ${mix(60, 200)})`; };
const footprint = (b: Built): string => {
  const fx = Math.sin(b.turn), fz = Math.cos(b.turn), sx = fz, sz = -fx, w = b.w / 2, d = b.d / 2;
  return path([[b.x + fx * d + sx * w, b.z + fz * d + sz * w], [b.x + fx * d - sx * w, b.z + fz * d - sz * w], [b.x - fx * d - sx * w, b.z - fz * d - sz * w], [b.x - fx * d + sx * w, b.z - fz * d + sz * w]], true);
};

export interface CityLook { view: string; layers: ReadonlySet<string>; /** A way on foot to show, as pieces of the town. */ route?: number[] }

export function cityOverlay(city: City, look: CityLook, u: number): string {
  const { plan } = city, { layers, view } = look, parts: string[] = [], s = Math.max(0.35, Math.min(2.2, u)), font = (px: number) => f(px * u);
  const ys = plan.levels.map((level) => level.y), low = Math.min(...ys), high = Math.max(...ys);
  if (layers.has('pads')) for (const pad of plan.pads) {
    if (pad.kind === 'floor') continue;
    const tint = pad.kind === 'stair' ? '#6b4f3c' : pad.kind === 'ramp' ? '#9a8c7c' : levelTint(pad.points[0][2], low, high);
    parts.push(`<path d="${path(pad.points)}" fill="none" stroke="${tint}" stroke-width="${f(2 * pad.half)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${view === 'plan' ? 0.92 : 0.5}"/>`);
  }
  if (layers.has('spans')) for (const span of plan.spans) parts.push(`<path d="${path(span.points)}" fill="none" stroke="${span.kind === 'rock' ? '#8a5a3c' : '#3a3530'}" stroke-width="${f(2 * span.half + 1)}" stroke-opacity=".75"/><path d="${path(span.points)}" fill="none" stroke="${span.kind === 'rock' ? '#b27a54' : '#d8cdb8'}" stroke-width="${f(2 * span.half)}"/>`);
  if (layers.has('districts')) for (const d of plan.districts) parts.push(`<path d="${path(d.points, true)}" fill="none" stroke="#2a211b" stroke-width="${f(1.2 * u)}" stroke-dasharray="${f(7 * u)} ${f(5 * u)}" stroke-opacity=".7"/>`);
  if (layers.has('buildings')) {
    const tint = (b: Built) => (view === 'access' ? WHO_TINT[b.reach] : view === 'ways' ? '#8c8377' : KIND_TINT[b.kind] ?? STATE_TINT[b.state] ?? '#b3a089');
    const groups = new Map<string, string[]>();
    for (const b of city.buildings) { const key = tint(b); let list = groups.get(key); if (!list) groups.set(key, list = []); list.push(footprint(b)); }
    for (const [key, list] of groups) parts.push(`<path d="${list.join('')}" fill="${key}" fill-opacity="${view === 'ways' ? 0.55 : 0.95}" stroke="#2a211b" stroke-width="${f(0.35 * s)}"/>`);
    // A door is a tick from the house to its street: what the plan promises.
    if (u < 1.6) parts.push(`<path d="${city.buildings.map((b) => { const dx = b.doorAt[0] - b.x, dz = b.doorAt[1] - b.z, long = Math.hypot(dx, dz) || 1; return `M${f(b.doorAt[0])} ${f(b.doorAt[1])}l${f((dx / long) * 1.6)} ${f((dz / long) * 1.6)}`; }).join('')}" stroke="#2a211b" stroke-width="${f(0.9 * s)}" fill="none"/>`);
  }
  if (layers.has('ways')) {
    const draw = (edge: Edge, tint: string, wide: number, dash?: string) => `<path d="${path(edge.line)}" fill="none" stroke="${tint}" stroke-width="${f(wide)}" ${dash ? `stroke-dasharray="${dash.split(' ').map((n) => f(Number(n) * wide)).join(' ')}"` : ''} stroke-linecap="${dash ? 'butt' : 'round'}" stroke-linejoin="round"/>`;
    const order = (edge: Edge) => (edge.who === 'pete' ? 3 : edge.who === 'staff' ? 2 : edge.who === 'car' ? 0 : 1);
    for (const edge of [...city.edges].sort((a, b) => order(a) - order(b))) {
      if (edge.lift) continue;
      const [tint, wide, dash] = KIND_LINE[edge.kind] ?? ['#ffffff', 1.5], thick = Math.max(wide, wide * s * 0.9);
      parts.push(draw(edge, '#2a211b', thick + 1.1 * s), draw(edge, view === 'ways' ? WHO_TINT[edge.who] : tint, thick, dash));
    }
  }
  if (look.route?.length) parts.push(`<path d="${look.route.map((id) => path(city.edges[id].line)).join('')}" fill="none" stroke="#3fd0ff" stroke-width="${f(4.2 * s)}" stroke-opacity=".85" stroke-linecap="round" stroke-linejoin="round"/>`);
  if (layers.has('lifts')) for (const lift of plan.lifts) {
    const [tint, wide, dash] = KIND_LINE[lift.kind], thick = wide * Math.max(1, s), line = lift.stops.map(([x, z]) => [x, z]);
    // A lift that goes straight up is a point on a plan: a ring says where.
    const flat = Math.hypot(line[line.length - 1][0] - line[0][0], line[line.length - 1][1] - line[0][1]) < 4;
    parts.push(flat ? `<circle cx="${f(line[0][0])}" cy="${f(line[0][1])}" r="${f(4.5 * Math.max(1, s))}" fill="${view === 'ways' ? WHO_TINT[lift.who] : tint}" stroke="#2a211b" stroke-width="${f(1.1 * s)}"/>` : `<path d="${path(line)}" fill="none" stroke="#2a211b" stroke-width="${f(thick + 1.2 * s)}"/><path d="${path(line)}" fill="none" stroke="${view === 'ways' ? WHO_TINT[lift.who] : tint}" stroke-width="${f(thick)}" stroke-dasharray="${dash!.split(' ').map((n) => f(Number(n) * thick)).join(' ')}"/>${line.map(([x, z]) => `<circle cx="${f(x)}" cy="${f(z)}" r="${f(2.2 * Math.max(1, s))}" fill="#ffffff" stroke="#2a211b" stroke-width="${f(0.8 * s)}"/>`).join('')}`);
    const [x, z] = line[line.length >> 1];
    parts.push(`<text x="${f(x + 7 * u)}" y="${f(z - 5 * u)}" font-size="${font(11)}" class="wm-name" fill="#7a1f4c">${esc(lift.name)}</text>`);
  }
  if (view === 'access') for (const fault of city.faults) parts.push(`<circle cx="${f(fault.x)}" cy="${f(fault.z)}" r="${f(9 * u)}" fill="none" stroke="#ff3b30" stroke-width="${f(2.4 * u)}"/>`);
  if (layers.has('gates')) for (const gate of plan.gates) parts.push(`<circle cx="${f(gate.x)}" cy="${f(gate.z)}" r="${f(6 * u)}" fill="#e0503c" stroke="#ffffff" stroke-width="${f(1.6 * u)}"/><text x="${f(gate.x + 9 * u)}" y="${f(gate.z + 4 * u)}" font-size="${font(12)}" class="wm-name" font-weight="700">${esc(gate.name)}</text>`);
  if (layers.has('sights')) for (const sight of plan.sights) parts.push(`<path d="M${f(sight.x)} ${f(sight.z - 6 * u)}l${f(1.8 * u)} ${f(4.2 * u)}l${f(4.4 * u)} ${f(0.4 * u)}l${f(-3.4 * u)} ${f(3 * u)}l${f(1.1 * u)} ${f(4.4 * u)}l${f(-3.9 * u)} ${f(-2.4 * u)}l${f(-3.9 * u)} ${f(2.4 * u)}l${f(1.1 * u)} ${f(-4.4 * u)}l${f(-3.4 * u)} ${f(-3 * u)}l${f(4.4 * u)} ${f(-0.4 * u)}Z" fill="${sight.kind === 'sealed' ? '#ff3b30' : sight.kind === 'secret' ? '#c79bff' : '#ffe27a'}" stroke="#2a211b" stroke-width="${f(0.8 * u)}"/><text x="${f(sight.x + 8 * u)}" y="${f(sight.z + 4 * u)}" font-size="${font(11)}" class="wm-note">${esc(sight.name)}</text>`);
  if (layers.has('districts')) for (const d of plan.districts) { const x = d.points.reduce((sum, p) => sum + p[0], 0) / d.points.length, z = d.points.reduce((sum, p) => sum + p[1], 0) / d.points.length; parts.push(`<text x="${f(x)}" y="${f(z)}" font-size="${font(15)}" text-anchor="middle" class="wm-land">${esc(d.name.toUpperCase())}</text>`); }
  if (layers.has('names') && u < 1.4) { const seen = new Set<string>(); for (const edge of city.edges) { const name = edge.way?.name; if (!name || seen.has(name) || edge.length < 60) continue; seen.add(name); const [x, z] = edge.line[edge.line.length >> 1]; parts.push(`<text x="${f(x)}" y="${f(z - 3 * u)}" font-size="${font(10)}" text-anchor="middle" class="wm-note">${esc(name)}</text>`); } }
  return parts.join('');
}

/** What the colours of a reading mean, as lines of a key. */
export function cityKey(view: string): [tint: string, label: string][] {
  if (view === 'access') return (['car', 'foot', 'staff', 'pete', 'none'] as const).map((who) => [WHO_TINT[who], `Porte atteinte : ${WHO_NAME[who].toLowerCase()}`]);
  if (view === 'ways') return (['car', 'foot', 'staff', 'pete'] as const).map((who) => [WHO_TINT[who], WHO_NAME[who]]);
  return [[STATE_TINT.lived, 'Habité'], [STATE_TINT.empty, 'Vide'], [STATE_TINT.works, 'Ouvrage ou lieu public'], [STATE_TINT.ruin, 'Ruine'], [STATE_TINT.sealed, 'Condamné'], [KIND_TINT.ship, 'Navire'], [KIND_TINT.crane, 'Grue, pylône'], ['#ff9a3c', 'Escalier'], ['#ff5fa8', 'Ascenseur, funiculaire'], ['#8fdcff', 'Passerelle']];
}

/**
 * The town cut across: the land along a line, the streets it meets as levels with their names, the houses that stand
 * near the cut. A town of terraces is read that way, not from above.
 */
export function citySection(city: City, height: (x: number, z: number) => number, from: [number, number], to: [number, number], width = 1400, title = ''): string {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / long, dz = (to[1] - from[1]) / long, n = Math.ceil(long), ground: number[] = [];
  for (let k = 0; k <= n; k++) ground.push(height(from[0] + dx * k, from[1] + dz * k));
  const low = Math.min(...ground) - 8, high = Math.max(...ground) + 60, scale = width / long, tall = Math.round((high - low) * scale) + 40, X = (m: number) => f(m * scale), Y = (y: number) => f((high - y) * scale + 20);
  const parts: string[] = [`<rect width="${width}" height="${tall}" fill="#f4ead6"/>`];
  parts.push(`<path d="M0 ${tall}${ground.map((y, k) => `L${X(k)} ${Y(y)}`).join('')}L${width} ${tall}Z" fill="#c98a5e" stroke="#5b3a26" stroke-width="1.2"/>`);
  // What stands within a few metres of the cut: houses as they are seen from the side.
  for (const b of city.buildings) {
    const along = (b.x - from[0]) * dx + (b.z - from[1]) * dz, off = Math.abs(-(b.x - from[0]) * dz + (b.z - from[1]) * dx);
    if (along < 0 || along > long || off > 14) continue;
    const wide = Math.abs(Math.sin(b.turn) * dx + Math.cos(b.turn) * dz) > 0.7 ? b.d : b.w;
    parts.push(`<rect x="${X(along - wide / 2)}" y="${Y(b.y + b.h)}" width="${X(wide)}" height="${f(b.h * scale)}" fill="${STATE_TINT[b.state] ?? '#b3a089'}" stroke="#2a211b" stroke-width=".7"/>`);
  }
  for (const span of city.plan.spans) for (let k = 0; k + 1 < span.points.length; k++) {
    const a = span.points[k], b = span.points[k + 1], sa = (a[0] - from[0]) * dx + (a[1] - from[1]) * dz, sb = (b[0] - from[0]) * dx + (b[1] - from[1]) * dz, oa = -(a[0] - from[0]) * dz + (a[1] - from[1]) * dx, ob = -(b[0] - from[0]) * dz + (b[1] - from[1]) * dx;
    if (Math.abs(oa) > 80 && Math.abs(ob) > 80) continue;
    parts.push(`<path d="M${X(sa)} ${Y(a[2])}L${X(sb)} ${Y(b[2])}" stroke="#3a3530" stroke-width="${f(Math.max(1.5, (span.thick ?? 1) * scale))}" fill="none"/>`);
  }
  for (const lift of city.plan.lifts) {
    const at = lift.stops.map(([x, z, y]) => [(x - from[0]) * dx + (z - from[1]) * dz, y, Math.abs(-(x - from[0]) * dz + (z - from[1]) * dx)]);
    if (at.some(([, , off]) => off > 60)) continue;
    parts.push(`<path d="M${at.map(([s, y]) => `${X(s)} ${Y(y)}`).join('L')}" stroke="#ff5fa8" stroke-width="2.2" stroke-dasharray="5 3" fill="none"/>${at.map(([s, y]) => `<circle cx="${X(s)}" cy="${Y(y)}" r="2.6" fill="#fff" stroke="#7a1f4c"/>`).join('')}`);
  }
  for (const level of city.plan.levels) parts.push(`<path d="M0 ${Y(level.y)}H${width}" stroke="#2a211b" stroke-width=".5" stroke-dasharray="2 5" opacity=".45"/><text x="6" y="${f(Number(Y(level.y)) - 3)}" font-size="10.5" font-family="Barlow, Arial, sans-serif" fill="#2a211b">${esc(level.name)} · ${Math.round(level.y)} m</text>`);
  if (title) parts.push(`<text x="${width - 8}" y="16" text-anchor="end" font-size="13" font-weight="700" font-family="Barlow, Arial, sans-serif" fill="#2a211b">${esc(title)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${tall}" viewBox="0 0 ${width} ${tall}">${parts.join('')}</svg>`;
}
