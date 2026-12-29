import type { City } from './city';
import type { WorldSpec } from './spec';

/**
 * A TOWN AS A SHEET. Quarters, tilled ground, ways, walls, houses, water, names: SVG in the metres of the world, the
 * same drawing for the plates of the documentation and for the design tool. Everything one may want to read is a layer
 * or a way of tinting: nothing is drawn that the plan does not hold.
 */
export interface SheetLook {
  layers?: Iterable<string>;
  /** kind | state | access | height | age | district | plain. */
  houses?: string;
  /** plain | who | age | kind. */
  streets?: string;
  /** Only what stood at that age of the town. */
  age?: number;
  /** The map round the town: its roads, its rail, its rivers. */
  spec?: WorldSpec;
  wash?: number;
  sightNames?: boolean;
  /** A block to show, pieces of way to show. */
  block?: number;
  route?: number[];
}
export const SHEET_LAYERS: [id: string, name: string, on: boolean][] = [['districts', 'Quartiers', false], ['plots', 'Jardins et cultures', true], ['blocks', 'Îlots', false], ['ways', 'Voies', true], ['spans', 'Ouvrages en l’air', true], ['water', 'Eau et conduites', false], ['fences', 'Murs et haies', true], ['buildings', 'Bâtiments', true], ['gates', 'Portes de la ville', true], ['sights', 'Points d’intérêt', false], ['names', 'Noms', true]];
export const SHEET_HOUSES: [id: string, name: string][] = [['kind', 'Usage'], ['state', 'État'], ['access', 'Accès'], ['height', 'Hauteur'], ['age', 'Époque'], ['district', 'Quartier'], ['plain', 'Plein']];
export const SHEET_STREETS: [id: string, name: string][] = [['plain', 'Plan'], ['who', 'Qui passe'], ['kind', 'Largeur'], ['age', 'Époque']];

const esc = (s: string): string => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const path = (pts: readonly (readonly (number | undefined)[])[], close = false): string => pts.map((p, k) => `${k ? 'L' : 'M'}${p[0]!.toFixed(1)} ${p[1]!.toFixed(1)}`).join('') + (close ? 'Z' : '');
export const SHEET_KIND: Record<string, string> = { adobe: '#c9a27a', house: '#d9c4a0', shop: '#e0b070', arcade: '#e4cf9c', villa: '#f0e6cf', pavilion: '#f0e6cf', hall: '#b9896a', greenhouse: '#a9d6c2', factory: '#8f8a86', tank: '#b0553a', chimney: '#b0553a', warehouse: '#a79a8c', depot: '#a79a8c', station: '#7d8fa6', mill: '#d7b98a', watertower: '#b0553a', shack: '#b58d6b', garage: '#9d9d95', scrap: '#8a5a44', motel: '#d0a890', farm: '#cdb78a', bath: '#e9e2d2', tower: '#c7a05e', civic: '#d8ccb4', buried: '#d8b77e', ruin: '#b8a48c', annex: '#c2b092', workshop: '#bfa588', porch: '#9c8468', collector: '#f4f0e6', stump: '#7a5f4e', wall: '#8c7a66', shed: '#c2b092', inn: '#d0a890', graft: '#8e3fa8', pier: '#8c8880', stall: '#b9a58c', well: '#7fb2c4', basin: '#b9d6dc', chapel: '#efe6d3', windpump: '#6f7a80' };
export const SHEET_STATE: Record<string, string> = { lived: '#e9b85f', empty: '#c9bfae', sealed: '#8f8196', ruin: '#9a8a78', works: '#8fa6a0' };
export const SHEET_ACCESS: Record<string, string> = { drive: '#e2863b', park: '#edc45a', walk: '#6fa3c7', service: '#9a9a9a', pete: '#8e3fa8', sealed: '#55505a', none: '#dd2222' };
export const SHEET_AGE = ['#888888', '#7a4a2a', '#8f9a3a', '#3f7fae', '#8a5aa0', '#c9812f', '#b23a3a', '#3d3d3d'];
export const SHEET_WHO: Record<string, string> = { car: '#e2863b', foot: '#3f7fae', staff: '#888888', pete: '#8e3fa8' };
const WET = new Set(['basin', 'well', 'watertower', 'tank', 'windpump', 'collector', 'graft', 'bath', 'mill']), ROUNDED = new Set(['tank', 'chimney', 'mill', 'watertower', 'collector', 'stump', 'well']);

/** What the texts of a sheet need: sizes in metres, so that a name is read at any scale. */
export const sheetStyle = (u: number): string => `<style>text{font-family:'Barlow','Helvetica Neue',Arial,sans-serif;fill:#2a211b;paint-order:stroke;stroke:#fbf3df;stroke-width:${3 * u}px;stroke-linejoin:round}.t{font-size:${13 * u}px}.h{font-size:${24 * u}px;font-weight:700}.q{font-size:${15 * u}px;font-weight:700;letter-spacing:${1.5 * u}px;fill:#3a2a20}.s{font-size:${11 * u}px;font-style:italic;fill:#4a3a2c}</style>`;

/** The four corners of a building. */
export const footprint = (b: { x: number; z: number; w: number; d: number; turn: number }): number[][] => { const fx = Math.sin(b.turn), fz = Math.cos(b.turn), rx = fz, rz = -fx, w = b.w / 2, d = b.d / 2; return [[b.x + rx * w + fx * d, b.z + rz * w + fz * d], [b.x - rx * w + fx * d, b.z - rz * w + fz * d], [b.x - rx * w - fx * d, b.z - rz * w - fz * d], [b.x + rx * w - fx * d, b.z + rz * w - fz * d]]; };
const heightTint = (h: number): string => { const t = Math.max(0, Math.min(1, (h - 3) / 22)); return `rgb(${Math.round(245 - 150 * t)},${Math.round(232 - 150 * t)},${Math.round(205 - 110 * t)})`; };

export function townSheet(city: City, o: SheetLook = {}): (u: number) => string {
  const plan = city.plan, layers = new Set(o.layers ?? ['plots', 'ways', 'spans', 'fences', 'buildings', 'names']), houses = o.houses ?? 'kind', streets = o.streets ?? 'plain', upTo = o.age ?? Infinity;
  const tints: Record<string, string> = Object.fromEntries(plan.districts.map((d, k) => [d.id, `hsl(${(k * 47 + 20) % 360} 45% 62%)`]));
  const near = (p: readonly (number | undefined)[]) => Math.hypot(p[0]! - plan.x, p[1]! - plan.z) < plan.radius + 400;
  return (u) => {
    const out: string[] = [];
    // What the map of the world draws round the town: its roads, its rail.
    if (o.spec && layers.has('ways')) for (const road of o.spec.roads ?? []) { if (!road.points.some(near)) continue; const rail = road.kind === 'rail'; out.push(`<path d="${path(road.points)}" fill="none" stroke="${rail ? '#4a4038' : '#8a7868'}" stroke-opacity="0.75" stroke-width="${rail ? 2.4 * u : road.kind === 'main' ? 9 : 6}" ${rail ? `stroke-dasharray="${7 * u} ${4 * u}"` : ''}/>`); }
    if (layers.has('districts')) for (const d of plan.districts.filter((one) => one.id !== 'les-confins')) out.push(`<path d="${path(d.points, true)}" fill="${tints[d.id]}" fill-opacity="${o.wash ?? 0.28}" stroke="${tints[d.id]}" stroke-width="${2 * u}" stroke-opacity="0.9"/>`);
    if (layers.has('plots')) for (const p of plan.plots ?? []) out.push(`<path d="${path(p, true)}" fill="#7f9a4a" fill-opacity="0.32" stroke="#5e7a36" stroke-width="${0.5 * u}" stroke-opacity="0.5"/>`);
    if (layers.has('blocks')) for (const b of city.blocks) out.push(`<path d="${path(b.points, true)}" fill="${b.district ? tints[b.district] ?? '#999' : '#999'}" fill-opacity="0.35" stroke="#333" stroke-width="${0.6 * u}"/>`);
    if (layers.has('water')) {
      for (const form of plan.site?.forms ?? []) if (form.kind === 'gully') out.push(`<path d="${path(form.points)}" fill="none" stroke="#3f7fae" stroke-opacity="0.55" stroke-width="${Math.max(4, 3 * u)}" stroke-dasharray="${9 * u} ${6 * u}" stroke-linecap="round"/>`);
      if (o.spec) for (const conduit of o.spec.network?.conduits ?? []) if (conduit.points.some(near)) out.push(`<path d="${path(conduit.points)}" fill="none" stroke="#8e3fa8" stroke-opacity="0.3" stroke-width="${1.6 * u}" stroke-dasharray="${2 * u} ${4 * u}"/>`);
      if (o.spec) for (const river of o.spec.water?.rivers ?? []) if (river.points.some(near)) out.push(`<path d="${path(river.points)}" fill="none" stroke="#3f7fae" stroke-opacity="0.35" stroke-width="${2 * u}" stroke-dasharray="${3 * u} ${5 * u}"/>`);
    }
    if (layers.has('ways')) {
      const drawn = plan.ways.map((way, w) => ({ way, line: city.traces[w].points })).filter(({ way }) => (way.age ?? 0) <= upTo).sort((a, b) => (a.way.half ?? 1.6) - (b.way.half ?? 1.6));
      const flying = (kind: string) => !['road', 'street', 'lane', 'ramp', 'stair'].includes(kind);
      for (const pass of [0, 1]) for (const { way, line } of drawn) {
        const half = way.half ?? 1.6, wide = Math.max(2 * half, 1.6 * u), steps = way.kind === 'stair' || way.kind === 'ladder', pete = way.who === 'pete', air = flying(way.kind);
        const fill = streets === 'who' ? SHEET_WHO[way.who] : streets === 'age' ? SHEET_AGE[way.age ?? 0] : streets === 'kind' ? (half >= 4.5 ? '#b23a3a' : half >= 2.6 ? '#e2a53b' : way.who === 'car' ? '#f4e3b0' : '#8fb4cf') : pete ? '#8e3fa8' : air ? '#f7efe0' : way.who === 'car' ? '#fbf1da' : '#efe6d3';
        if (pass === 0) { if (!pete) out.push(`<path d="${path(line)}" fill="none" stroke="${air ? '#3a2a20' : '#6b5646'}" stroke-width="${wide + (air ? 2.4 : 1.4) * u}" stroke-linecap="butt" stroke-linejoin="round"/>`); }
        else out.push(`<path d="${path(line)}" fill="none" stroke="${fill}" stroke-width="${pete ? 1.8 * u : wide}" stroke-linecap="${air ? 'butt' : 'round'}" stroke-linejoin="round"${steps ? ' stroke-dasharray="1.2 1.2"' : pete ? ` stroke-dasharray="${4 * u} ${3 * u}"` : ''}/>`);
      }
    }
    if (o.route?.length) for (const e of o.route) out.push(`<path d="${path(city.edges[e].line)}" fill="none" stroke="#12c2e9" stroke-opacity="0.9" stroke-width="${Math.max(3.2, 3.4 * u)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (layers.has('spans')) for (const s of plan.spans) { const wet = layers.has('water') && s.kind === 'platform'; out.push(`<path d="${path(s.points)}" fill="none" stroke="${wet ? '#2f6f9e' : s.kind === 'platform' ? '#5d6f7d' : '#3a2a20'}" stroke-opacity="${s.kind === 'platform' ? 0.85 : 0.5}" stroke-width="${2 * s.half}" stroke-linecap="butt"/>`); }
    for (const f of plan.fences ?? []) {
      if (f.kind === 'pipe') { if (layers.has('water')) out.push(`<path d="${path(f.points)}" fill="none" stroke="#8e3fa8" stroke-width="${Math.max(2.2, 2.4 * u)}" stroke-linecap="round"/>${f.name ? `<text class="s" x="${f.points[f.points.length - 1][0]}" y="${f.points[f.points.length - 1][1] - 6 * u}" text-anchor="middle">${esc(f.name)}</text>` : ''}`); else if (layers.has('fences')) out.push(`<path d="${path(f.points)}" fill="none" stroke="#6a3a80" stroke-opacity="0.6" stroke-width="${Math.max(1.2, 1.1 * u)}"/>`); }
      else if (layers.has('fences')) out.push(`<path d="${path(f.points)}" fill="none" stroke="${f.kind === 'hedge' ? '#5e7a36' : '#5a483a'}" stroke-width="${Math.max(0.5, 0.9 * u)}"/>`);
    }
    if (layers.has('buildings')) for (const b of city.buildings) {
      if ((b.age ?? 0) > upTo || b.kind === 'pier') continue;
      const fill = layers.has('water') && WET.has(b.kind) ? '#4f93c4' : houses === 'state' ? SHEET_STATE[b.state] : houses === 'access' ? SHEET_ACCESS[b.access] : houses === 'height' ? heightTint(b.h) : houses === 'age' ? SHEET_AGE[b.age ?? 0] : houses === 'district' ? tints[b.district ?? ''] ?? '#bbb' : houses === 'plain' ? '#3d3530' : SHEET_KIND[b.kind] ?? '#cbbfa8';
      if (b.kind === 'collector') out.push(`<circle cx="${b.x}" cy="${b.z}" r="${(b.span ?? b.w) / 2}" fill="#3f7fae" fill-opacity="0.13" stroke="#3f7fae" stroke-width="${1.2 * u}" stroke-dasharray="${5 * u} ${3 * u}"/><circle cx="${b.x}" cy="${b.z}" r="${b.w / 2}" fill="#f4f0e6" stroke="#3a2a20" stroke-width="${0.8 * u}"/>`);
      else if (ROUNDED.has(b.kind) || b.kind === 'graft') out.push(`<circle cx="${b.x}" cy="${b.z}" r="${b.w / 2}" fill="${fill}" stroke="#3a2a20" stroke-width="${0.45 * u}"/>`);
      else out.push(`<path d="${path(footprint(b), true)}" fill="${fill}" stroke="#3a2a20" stroke-width="${0.45 * u}"/>`);
    }
    if (layers.has('spans')) for (const b of city.buildings) if (b.kind === 'pier' && (b.age ?? 0) <= upTo) out.push(`<path d="${path(footprint(b), true)}" fill="#6f6a64" stroke="#2f2a26" stroke-width="${0.4 * u}"/>`);
    if (o.block !== undefined && city.blocks[o.block]) out.push(`<path d="${path(city.blocks[o.block].points, true)}" fill="#12c2e9" fill-opacity="0.16" stroke="#12c2e9" stroke-width="${2.4 * u}"/>`);
    if (layers.has('gates')) for (const g of plan.gates) out.push(`<circle cx="${g.x}" cy="${g.z}" r="${7 * u}" fill="#fff" stroke="#b23a3a" stroke-width="${2.5 * u}"/><text class="t" x="${g.x + 10 * u}" y="${g.z + 4 * u}">${esc(g.name)}</text>`);
    if (layers.has('sights')) for (const s of plan.sights) out.push(`<circle cx="${s.x}" cy="${s.z}" r="${4 * u}" fill="${s.kind === 'secret' ? '#8e3fa8' : s.kind === 'view' || s.kind === 'water' ? '#3f7fae' : '#b23a3a'}" stroke="#fff" stroke-width="${u}"/>${o.sightNames ? `<text class="s" x="${s.x + 6 * u}" y="${s.z + 4 * u}">${esc(s.name)}</text>` : ''}`);
    if (layers.has('names')) {
      for (const d of plan.districts.filter((one) => one.id !== 'les-confins' && (one.age ?? 0) <= upTo)) { let x = 0, z = 0; for (const p of d.points) { x += p[0]; z += p[1]; } out.push(`<text class="q" x="${x / d.points.length}" y="${z / d.points.length}" text-anchor="middle">${esc(d.name.toUpperCase())}</text>`); }
      // A name of a building is read from close by: at the scale of the whole town only what the whole town sees is named.
      for (const b of plan.buildings) if (b.name && b.kind !== 'pier' && (b.age ?? 0) <= upTo && (u < 1.1 || b.h >= 26)) out.push(`<text class="s" x="${b.x}" y="${b.z - Math.max(b.w, b.d) / 2 - 3 * u}" text-anchor="middle">${esc(b.name)}</text>`);
    }
    return out.join('');
  };
}
