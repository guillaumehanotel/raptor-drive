// A town as a drawing over its land: quarters, tilled ground, ways, walls, houses, names. SVG in the metres of the world.
import { lib } from './map.mjs';
const { shapeOf } = lib;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const path = (pts, close) => pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + (close ? 'Z' : '');
const FAMILY = { adobe: '#c9a27a', house: '#d9c4a0', shop: '#e0b070', arcade: '#e4cf9c', villa: '#f0e6cf', pavilion: '#f0e6cf', hall: '#b9896a', greenhouse: '#a9d6c2', factory: '#8f8a86', tank: '#b0553a', chimney: '#b0553a', warehouse: '#a79a8c', depot: '#a79a8c', station: '#7d8fa6', mill: '#d7b98a', watertower: '#b0553a', shack: '#b58d6b', garage: '#9d9d95', scrap: '#8a5a44', motel: '#d0a890', farm: '#cdb78a', bath: '#e9e2d2', tower: '#c7a05e', civic: '#d8ccb4', buried: '#d8b77e', ruin: '#b8a48c', annex: '#c2b092', workshop: '#bfa588', porch: '#9c8468', collector: '#f4f0e6', stump: '#7a5f4e', wall: '#8c7a66', shed: '#c2b092', inn: '#d0a890' };
const STATE = { lived: '#e9b85f', empty: '#c9bfae', sealed: '#8f8196', ruin: '#9a8a78', works: '#8fa6a0' };
const ACCESS = { drive: '#e2863b', park: '#edc45a', walk: '#6fa3c7', service: '#9a9a9a', pete: '#8e3fa8', sealed: '#55505a', none: '#d22' };
const AGES = ['#888', '#7a4a2a', '#8f9a3a', '#3f7fae', '#8a5aa0', '#c9812f', '#b23a3a', '#3d3d3d'];
const WHO = { car: '#e2863b', foot: '#3f7fae', staff: '#888', pete: '#8e3fa8' };

/** The footprint of a building: its four corners. */
export const footprint = (b) => { const fx = Math.sin(b.turn), fz = Math.cos(b.turn), rx = fz, rz = -fx, w = b.w / 2, d = b.d / 2; return [[b.x + rx * w + fx * d, b.z + rz * w + fz * d], [b.x - rx * w + fx * d, b.z - rz * w + fz * d], [b.x - rx * w - fx * d, b.z - rz * w - fz * d], [b.x + rx * w - fx * d, b.z + rz * w - fz * d]]; };
const heightTint = (h) => { const t = Math.max(0, Math.min(1, (h - 3) / 22)); return `rgb(${Math.round(245 - 150 * t)},${Math.round(232 - 150 * t)},${Math.round(205 - 110 * t)})`; };

/**
 * o.layers: any of districts, plots, ways, spans, fences, buildings, names, gates, sights, blocks.
 * o.houses: kind | state | access | height | age | district | plain. o.streets: plain | who | age | kind.
 */
export function sheet(city, o = {}) {
  const plan = city.plan, layers = new Set(o.layers ?? ['plots', 'ways', 'spans', 'fences', 'buildings', 'names']), houses = o.houses ?? 'kind', streets = o.streets ?? 'plain', upTo = o.age ?? Infinity;
  const tints = Object.fromEntries(plan.districts.map((d, k) => [d.id, `hsl(${(k * 47 + 20) % 360} 45% 62%)`]));
  return (u) => {
    const out = [];
    // What the map of the world draws round the town: its roads, its rail.
    if (o.spec && layers.has('ways')) for (const road of o.spec.roads ?? []) { const rail = road.kind === 'rail'; out.push(`<path d="${path(road.points)}" fill="none" stroke="${rail ? '#4a4038' : '#8a7868'}" stroke-opacity="0.75" stroke-width="${rail ? 2.4 * u : road.kind === 'main' ? 9 : 6}" ${rail ? `stroke-dasharray="${7 * u} ${4 * u}"` : ''}/>`); }
    if (layers.has('districts')) for (const d of plan.districts.filter((d) => d.id !== 'les-confins')) out.push(`<path d="${path(d.points, true)}" fill="${tints[d.id]}" fill-opacity="${o.wash ?? 0.28}" stroke="${tints[d.id]}" stroke-width="${2 * u}" stroke-opacity="0.9"/>`);
    if (layers.has('plots')) for (const p of plan.plots ?? []) out.push(`<path d="${path(p, true)}" fill="#7f9a4a" fill-opacity="0.32" stroke="#5e7a36" stroke-width="${0.5 * u}" stroke-opacity="0.5"/>`);
    if (layers.has('blocks')) for (const b of city.blocks) out.push(`<path d="${path(b.points, true)}" fill="${b.district ? tints[b.district] : '#999'}" fill-opacity="0.35" stroke="#333" stroke-width="${0.6 * u}"/>`);
    if (layers.has('ways')) {
      const drawn = plan.ways.map((way, w) => ({ way, line: city.traces[w].points })).filter(({ way }) => (way.age ?? 0) <= upTo).sort((a, b) => (a.way.half ?? 1.6) - (b.way.half ?? 1.6));
      const flying = (way) => !['road', 'street', 'lane', 'ramp', 'stair'].includes(way.kind);
      for (const pass of [0, 1]) for (const { way, line } of drawn) {
        const half = way.half ?? 1.6, wide = Math.max(2 * half, 1.6 * u), steps = way.kind === 'stair' || way.kind === 'ladder', pete = way.who === 'pete';
        const fill = streets === 'who' ? WHO[way.who] : streets === 'age' ? AGES[way.age ?? 0] : streets === 'kind' ? (way.who === 'car' ? '#fff3d6' : '#e8e0d0') : pete ? '#8e3fa8' : flying(way) ? '#f7efe0' : way.who === 'car' ? '#fbf1da' : '#efe6d3';
        if (pass === 0) { if (!pete) out.push(`<path d="${path(line)}" fill="none" stroke="${flying(way) ? '#3a2a20' : '#6b5646'}" stroke-width="${wide + (flying(way) ? 2.4 : 1.4) * u}" stroke-linecap="butt" stroke-linejoin="round"/>`); }
        else out.push(`<path d="${path(line)}" fill="none" stroke="${fill}" stroke-width="${pete ? 1.6 * u : wide}" stroke-linecap="${flying(way) ? 'butt' : 'round'}" stroke-linejoin="round"${steps ? ` stroke-dasharray="${1.2} ${1.2}"` : pete ? ` stroke-dasharray="${4 * u} ${3 * u}"` : ''}/>`);
      }
    }
    if (layers.has('spans')) for (const s of plan.spans) out.push(`<path d="${path(s.points)}" fill="none" stroke="${s.kind === 'platform' ? '#5d6f7d' : '#3a2a20'}" stroke-opacity="${s.kind === 'platform' ? 0.85 : 0.5}" stroke-width="${2 * s.half}" stroke-linecap="butt"/>`);
    if (layers.has('fences')) for (const f of plan.fences ?? []) out.push(`<path d="${path(f.points)}" fill="none" stroke="${f.kind === 'hedge' ? '#5e7a36' : '#5a483a'}" stroke-width="${Math.max(0.5, 0.9 * u)}"/>`);
    if (layers.has('buildings')) for (const b of city.buildings) {
      if ((b.age ?? 0) > upTo) continue;
      const fill = houses === 'state' ? STATE[b.state] : houses === 'access' ? ACCESS[b.access] : houses === 'height' ? heightTint(b.h) : houses === 'age' ? AGES[b.age ?? 0] : houses === 'district' ? tints[b.district] ?? '#bbb' : houses === 'plain' ? '#3d3530' : FAMILY[b.kind] ?? '#cbbfa8';
      if (o.parts === false || !shapeOf) { out.push(`<path d="${path(footprint(b), true)}" fill="${fill}" stroke="#3a2a20" stroke-width="${0.45 * u}"/>`); continue; }
      const round = b.kind === 'tank' || b.kind === 'chimney' || b.kind === 'mill' || b.kind === 'watertower' || b.kind === 'collector' || b.kind === 'stump';
      if (b.kind === 'collector') out.push(`<circle cx="${b.x}" cy="${b.z}" r="${b.w / 2}" fill="#3f7fae" fill-opacity="0.13" stroke="#3f7fae" stroke-width="${1.2 * u}" stroke-dasharray="${5 * u} ${3 * u}"/><circle cx="${b.x}" cy="${b.z}" r="${b.w * 0.1}" fill="#f4f0e6" stroke="#3a2a20" stroke-width="${0.8 * u}"/>`);
      else if (round) out.push(`<circle cx="${b.x}" cy="${b.z}" r="${b.w / 2}" fill="${fill}" stroke="#3a2a20" stroke-width="${0.45 * u}"/>`);
      else out.push(`<path d="${path(footprint(b), true)}" fill="${fill}" stroke="#3a2a20" stroke-width="${0.45 * u}"/>`);
    }
    if (layers.has('gates')) for (const g of plan.gates) out.push(`<circle cx="${g.x}" cy="${g.z}" r="${7 * u}" fill="#fff" stroke="#b23a3a" stroke-width="${2.5 * u}"/><text class="t" x="${g.x + 10 * u}" y="${g.z + 4 * u}">${esc(g.name)}</text>`);
    if (layers.has('sights')) for (const s of plan.sights) out.push(`<circle cx="${s.x}" cy="${s.z}" r="${4 * u}" fill="${s.kind === 'secret' ? '#8e3fa8' : s.kind === 'view' ? '#3f7fae' : '#b23a3a'}" stroke="#fff" stroke-width="${u}"/>${o.sightNames ? `<text class="s" x="${s.x + 6 * u}" y="${s.z + 4 * u}">${esc(s.name)}</text>` : ''}`);
    if (layers.has('names')) {
      for (const d of plan.districts.filter((d) => d.id !== 'les-confins')) { let x = 0, z = 0; for (const p of d.points) { x += p[0]; z += p[1]; } out.push(`<text class="q" x="${x / d.points.length}" y="${z / d.points.length}" text-anchor="middle">${esc(d.name.toUpperCase())}</text>`); }
      for (const b of plan.buildings) if (b.name && b.kind !== 'pier' && (b.age ?? 0) <= upTo) out.push(`<text class="s" x="${b.x}" y="${b.z - Math.max(b.w, b.d) / 2 - 3 * u}" text-anchor="middle">${esc(b.name)}</text>`);
    }
    return out.join('');
  };
}
