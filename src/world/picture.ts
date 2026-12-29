import { groundColor } from '../tones';
import { type Box, heart, round } from './geometry';
import type { Place, PlaceKind, RoadKind, WorldSpec } from './spec';
import type { World } from './terrain';

/**
 * THE DRAWN WORLD AS A MAP. Two halves that the workshop (in the page) and the tools (in Node) share: the ground as an image,
 * point by point, and everything that is drawn over it as SVG, in metres. Nothing here knows of a canvas or of a file.
 */

/** The sheets one lays over the ground, in the order of the panel. */
export const LAYERS: [id: string, name: string, on: boolean][] = [
  ['regions', 'Régions', true], ['oldwater', 'Eau d’avant la Coupure', false], ['water', 'Eau d’aujourd’hui', true], ['shore', 'Ancien littoral', true], ['blight', 'Corruption', false],
  ['towns', 'Villes', true], ['villages', 'Villages et relais', true], ['districts', 'Quartiers', false], ['main', 'Routes principales', true], ['road', 'Routes secondaires', true], ['track', 'Pistes', true], ['trail', 'Sentiers', false], ['rail', 'Voies ferrées', true],
  ['network', 'Réseau hydraulique', false], ['sights', 'Points d’intérêt', true], ['views', 'Points de vue', false], ['limits', 'Limites du monde', true], ['names', 'Noms', true],
];
/** What the ground itself shows. */
export const GROUNDS: [id: string, name: string][] = [['relief', 'Relief'], ['altitude', 'Altitude'], ['slopes', 'Pentes'], ['biomes', 'Biomes']];

const RAMP: [number, number, number, number][] = [[0, 236, 242, 240], [45, 214, 228, 212], [100, 233, 224, 180], [180, 224, 190, 128], [280, 201, 142, 88], [400, 168, 100, 62], [620, 104, 64, 50]];
const DESERT_TINT = [[236, 205, 132], [214, 178, 128], [190, 96, 62], [226, 222, 214], [206, 104, 60], [196, 120, 84]];
const srgb = (v: number): number => 255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2);

/** Heights of a view, one per point of the image and one more all round: they are asked once, and every look of the ground is drawn from them. */
export function heightsOf(world: World, box: Box, width: number, height: number, rows?: [from: number, to: number], into?: Float32Array): Float32Array {
  const out = into ?? new Float32Array((width + 2) * (height + 2)), sx = (box.x1 - box.x0) / width, sz = (box.z1 - box.z0) / height;
  for (let j = rows ? rows[0] : 0; j < (rows ? rows[1] : height + 2); j++) for (let i = 0; i < width + 2; i++) out[j * (width + 2) + i] = world.height(box.x0 + (i - 0.5) * sx, box.z0 + (j - 0.5) * sz);
  return out;
}

/** The ground as an image: RGBA, `width` × `height`, the north up. `rows`: only these lines, to draw it a little at a time. */
export function paintGround(world: World, box: Box, width: number, height: number, heights: Float32Array, mode: string, pixels: Uint8ClampedArray, rows?: [from: number, to: number]): void {
  const sx = (box.x1 - box.x0) / width, sz = (box.z1 - box.z0) / height, row = width + 2, lift = Math.min(3.2, Math.max(1, sx / 9)), step = sx > 24 ? 100 : sx > 6 ? 50 : sx > 2 ? 10 : 5;
  for (let j = rows ? rows[0] : 0; j < (rows ? rows[1] : height); j++) for (let i = 0; i < width; i++) {
    const k = (j + 1) * row + i + 1, h = heights[k], dx = (heights[k + 1] - heights[k - 1]) / (2 * sx), dz = (heights[k + row] - heights[k - row]) / (2 * sz), x = box.x0 + (i + 0.5) * sx, z = box.z0 + (j + 0.5) * sz;
    // Lit from the north-west, as every map is.
    const nx = -dx * lift, nz = -dz * lift, shade = Math.min(1.22, Math.max(0.5, 0.5 + (-0.6 * nx - 0.62 * nz + 0.5) / Math.sqrt(nx * nx + 1 + nz * nz)));
    let r: number, g: number, b: number;
    if (mode === 'altitude') {
      let n = 1; while (n < RAMP.length - 1 && RAMP[n][0] < h) n++;
      const a = RAMP[n - 1], c = RAMP[n], t = Math.min(1, Math.max(0, (h - a[0]) / (c[0] - a[0])));
      r = a[1] + (c[1] - a[1]) * t; g = a[2] + (c[2] - a[2]) * t; b = a[3] + (c[3] - a[3]) * t;
    } else if (mode === 'slopes') {
      const slope = Math.hypot(dx, dz);
      [r, g, b] = slope < 0.07 ? [226, 232, 214] : slope < 0.15 ? [203, 220, 160] : slope < 0.34 ? [240, 214, 120] : slope < 1.19 ? [232, 150, 84] : [176, 62, 54];
    } else if (mode === 'biomes') {
      const shares = world.biomesAt(x, z); r = g = b = 0;
      for (let n = 0; n < 6; n++) { r += shares[n] * DESERT_TINT[n][0]; g += shares[n] * DESERT_TINT[n][1]; b += shares[n] * DESERT_TINT[n][2]; }
    } else {
      const s = world.sample(x, z), [lr, lg, lb] = groundColor(s.rock, s.salt, s.gravel, s.heat, world.biomesAt(x, z));
      r = srgb(lr) * 1.06 + 8; g = srgb(lg) * 1.06 + 8; b = srgb(lb) * 1.06 + 8;
    }
    const light = mode === 'slopes' ? 0.75 + 0.25 * shade : shade, line = Math.floor(h / step) !== Math.floor(heights[k + 1] / step) || Math.floor(h / step) !== Math.floor(heights[k + row] / step) ? (mode === 'slopes' ? 1 : 0.8) : 1, o = (j * width + i) * 4;
    pixels[o] = r * light * line; pixels[o + 1] = g * light * line; pixels[o + 2] = b * light * line; pixels[o + 3] = 255;
  }
}

const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const path = (points: readonly (readonly (number | undefined)[])[], closed = false): string => `M${points.map(([x, z]) => `${Math.round(x!)} ${Math.round(z!)}`).join('L')}${closed ? 'Z' : ''}`;
const middle = (points: readonly (readonly number[])[]): [number, number] => { let x = 0, z = 0; for (const p of points) { x += p[0]; z += p[1]; } return [x / points.length, z / points.length]; };

const ROAD_LOOK: Record<RoadKind, { wide: number; color: string; edge: string; dash?: string }> = {
  main: { wide: 3.6, color: '#f6e7a8', edge: '#5b4a2a' }, road: { wide: 2.4, color: '#fbf6e6', edge: '#6b5a3a' }, track: { wide: 1.5, color: '#8a5a34', edge: '', dash: '5 3' },
  trail: { wide: 1, color: '#7a4a2a', edge: '', dash: '1.5 2.5' }, rail: { wide: 1.6, color: '#2c2c30', edge: '', dash: '' },
};
const PLACE_LOOK: Record<PlaceKind, { size: number; r: number; fill: string; layer: string; weight?: number; shape?: 'square' | 'diamond' | 'eye' | 'star' }> = {
  capital: { size: 16, r: 6, fill: '#b23a2e', layer: 'towns', weight: 700, shape: 'star' }, city: { size: 14.5, r: 5, fill: '#b23a2e', layer: 'towns', weight: 700 }, town: { size: 12, r: 3.6, fill: '#3a2f28', layer: 'towns', weight: 600 },
  village: { size: 10.5, r: 2.8, fill: '#fbf6e6', layer: 'villages' }, relay: { size: 10, r: 2.4, fill: '#e8b23a', layer: 'villages' }, home: { size: 11, r: 3.2, fill: '#2f7a6e', layer: 'towns', weight: 600, shape: 'square' },
  works: { size: 10, r: 2.8, fill: '#3c6e9a', layer: 'sights', shape: 'square' }, ruin: { size: 10, r: 2.6, fill: '#8d8478', layer: 'sights', shape: 'diamond' }, wreck: { size: 10, r: 2.6, fill: '#8d8478', layer: 'sights', shape: 'diamond' },
  story: { size: 10, r: 2.8, fill: '#d2691e', layer: 'sights', shape: 'diamond' }, view: { size: 10, r: 2.6, fill: '#ffffff', layer: 'views', shape: 'eye' }, secret: { size: 10, r: 2.4, fill: '#6b3fa0', layer: 'views', shape: 'diamond' }, landmark: { size: 10.5, r: 2.8, fill: '#3a2f28', layer: 'sights', shape: 'diamond' },
};
const WATER: Record<string, string> = { running: '#2f8fa8', trickle: '#4aa3b8', dry: '#9bb8b4', broken: '#7a4a9a' };

/** A place, drawn `u` metres to the pixel. */
function mark(p: Place, u: number, names: boolean): string {
  const look = PLACE_LOOK[p.kind], r = look.r * u, edge = `stroke="#2a211b" stroke-width="${u}"`;
  const body = look.shape === 'square' ? `<rect x="${p.x - r}" y="${p.z - r}" width="${2 * r}" height="${2 * r}" fill="${look.fill}" ${edge}/>`
    : look.shape === 'diamond' ? `<path d="M${p.x} ${p.z - 1.3 * r}L${p.x + 1.3 * r} ${p.z}L${p.x} ${p.z + 1.3 * r}L${p.x - 1.3 * r} ${p.z}Z" fill="${look.fill}" ${edge}/>`
    : look.shape === 'eye' ? `<circle cx="${p.x}" cy="${p.z}" r="${r}" fill="${look.fill}" ${edge}/><circle cx="${p.x}" cy="${p.z}" r="${0.4 * r}" fill="#2a211b"/>`
    : look.shape === 'star' ? `<circle cx="${p.x}" cy="${p.z}" r="${1.5 * r}" fill="none" stroke="${look.fill}" stroke-width="${1.2 * u}"/><circle cx="${p.x}" cy="${p.z}" r="${r}" fill="${look.fill}" ${edge}/>`
    : `<circle cx="${p.x}" cy="${p.z}" r="${r}" fill="${look.fill}" ${edge}/>`;
  const name = names ? `<text x="${p.x + (look.r + 3) * u}" y="${p.z + 0.36 * look.size * u}" font-size="${look.size * u}" font-weight="${look.weight ?? 500}" class="wm-name">${esc(p.name)}</text>` : '';
  return `<g data-place="${p.id}">${body}${name}</g>`;
}

/** Everything drawn over the ground, as the inside of an SVG whose units are metres. `u`: metres to the pixel, so that lines and names keep their size. */
/** The lettering of a map, for a sheet drawn at `u` metres a pixel. */
export const mapStyle = (u: number): string => `<style>.wm-name{font-family:'Barlow','Helvetica Neue',Arial,sans-serif;fill:#2a211b;paint-order:stroke;stroke:#fbf6e6;stroke-width:${3 * u}px;stroke-linejoin:round}.wm-land{font-family:'Barlow Condensed','Barlow','Arial Narrow',Arial,sans-serif;fill:#2a211b;fill-opacity:.55;text-anchor:middle;font-weight:700;letter-spacing:${2.5 * u}px;text-transform:uppercase}.wm-note{font-family:'Barlow',Arial,sans-serif;font-style:italic;fill:#1f5f6e;paint-order:stroke;stroke:#fbf6e6;stroke-width:${2.4 * u}px}</style>`;

export function overlay(world: World, layers: ReadonlySet<string>, u: number): string {
  const { spec } = world, out: string[] = [], names = layers.has('names'), has = (id: string) => layers.has(id);
  out.push(mapStyle(u));
  if (has('regions')) for (const r of spec.regions) {
    out.push(`<path d="${path(r.points, true)}" fill="none" stroke="#2a211b" stroke-opacity=".5" stroke-width="${1.2 * u}" stroke-dasharray="${7 * u} ${5 * u}"/>`);
    if (names) { const [x, z] = heart(r.points, world.box); out.push(`<text x="${x}" y="${z}" font-size="${17 * u}" class="wm-land">${esc(r.name)}</text>`); }
  }
  if (has('blight')) for (const zone of spec.blight) out.push(`<path d="${path(zone.points, true)}" fill="#5a2a7a" fill-opacity="${0.12 + 0.22 * (zone.strength ?? 0.5)}" stroke="#5a2a7a" stroke-width="${1.2 * u}" stroke-dasharray="${2 * u} ${3 * u}"/>${names ? `<text x="${middle(zone.points)[0]}" y="${middle(zone.points)[1]}" font-size="${10 * u}" class="wm-note" style="fill:#5a2a7a" text-anchor="middle">${esc(zone.name)}</text>` : ''}`);
  if (has('shore')) for (const b of spec.relief.basins) {
    out.push(`<path d="${path(round(b.points, 180), true)}" fill="none" stroke="#1f7a8a" stroke-width="${(b.kind === 'sea' ? 2 : 1.2) * u}"/>`);
    if (names && b.kind === 'sea') { const [x, z] = heart(b.points, world.box); out.push(`<text x="${x}" y="${z + 26 * u}" font-size="${11 * u}" class="wm-note" text-anchor="middle">ancien rivage · ${b.level} m</text>`); }
  }
  if (has('oldwater')) {
    for (const b of spec.relief.basins) out.push(`<path d="${path(round(b.points, 180), true)}" fill="#3f9fc0" fill-opacity=".38"/>`);
    for (const zone of spec.water.aquifers) out.push(`<path d="${path(zone.points, true)}" fill="#3f9fc0" fill-opacity=".1" stroke="#3f9fc0" stroke-width="${1.2 * u}" stroke-dasharray="${1.5 * u} ${3 * u}"/>${names ? `<text x="${middle(zone.points)[0]}" y="${middle(zone.points)[1] + 34 * u}" font-size="${9.5 * u}" class="wm-note" text-anchor="middle">${esc(zone.name)}</text>` : ''}`);
    for (const r of spec.water.rivers) out.push(`<path d="${path(r.points)}" fill="none" stroke="#2f8fc0" stroke-width="${3.4 * u}" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  if (has('water')) {
    for (const r of spec.water.rivers) { out.push(`<path d="${path(r.points)}" fill="none" stroke="${WATER[r.state]}" stroke-width="${(r.state === 'dry' ? 1.4 : 2) * u}" ${r.state === 'dry' ? `stroke-dasharray="${5 * u} ${4 * u}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>`); if (names) { const m = r.points[Math.floor(r.points.length / 2)]; out.push(`<text x="${m[0] + 6 * u}" y="${m[1] - 5 * u}" font-size="${9.5 * u}" class="wm-note">${esc(r.name)}</text>`); } }
    for (const s of spec.water.springs) out.push(`<circle cx="${s.x}" cy="${s.z}" r="${3 * u}" fill="${s.state === 'dry' ? '#fbf6e6' : WATER[s.state]}" stroke="#1f5f6e" stroke-width="${1.2 * u}"/>${names ? `<text x="${s.x + 6 * u}" y="${s.z + 3 * u}" font-size="${9 * u}" class="wm-note">${esc(s.name)}</text>` : ''}`);
  }
  if (has('network')) {
    for (const c of spec.network.conduits) out.push(`<path d="${path(c.points)}" fill="none" stroke="${c.kind === 'root' ? (c.state === 'broken' ? '#3a1f4a' : '#7a4a9a') : '#1fa3a8'}" stroke-width="${(c.kind === 'root' ? 2.6 : 2) * u}" stroke-opacity=".85" ${c.kind === 'canal' ? `stroke-dasharray="${6 * u} ${2 * u}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>${names ? `<text x="${c.points[c.points.length >> 1][0] + 6 * u}" y="${c.points[c.points.length >> 1][1] + 12 * u}" font-size="${9 * u}" class="wm-note" style="fill:${c.kind === 'root' ? '#5a2a7a' : '#0f6f74'}">${esc(c.name)}</text>` : ''}`);
    for (const work of spec.network.works) out.push(`<rect x="${work.x - 3 * u}" y="${work.z - 3 * u}" width="${6 * u}" height="${6 * u}" fill="#1fa3a8" stroke="#0f4f54" stroke-width="${u}" transform="rotate(45 ${work.x} ${work.z})"/>${names ? `<text x="${work.x + 7 * u}" y="${work.z - 5 * u}" font-size="${9 * u}" class="wm-note" style="fill:#0f6f74">${esc(work.name)}</text>` : ''}`);
  }
  // The roads as they lie, the smaller under the wider.
  for (const kind of ['trail', 'track', 'rail', 'road', 'main'] as RoadKind[]) {
    if (!has(kind)) continue;
    const look = ROAD_LOOK[kind];
    for (const road of world.roads) {
      if (road.spec.kind !== kind) continue;
      const d = path(road.line), faded = road.spec.state === 'buried' ? ' stroke-opacity=".55"' : '';
      if (look.edge) out.push(`<path d="${d}" fill="none" stroke="${look.edge}" stroke-width="${(look.wide + 1.6) * u}" stroke-linecap="round" stroke-linejoin="round"/>`);
      out.push(`<path data-road="${road.spec.id}" d="${d}" fill="none" stroke="${look.color}" stroke-width="${look.wide * u}"${faded} ${look.dash ? `stroke-dasharray="${look.dash.split(' ').map((n) => Number(n) * u).join(' ')}"` : ''} stroke-linecap="${kind === 'rail' ? 'butt' : 'round'}" stroke-linejoin="round"/>`);
      if (kind === 'rail') out.push(`<path d="${d}" fill="none" stroke="#2c2c30" stroke-width="${4.4 * u}" stroke-dasharray="${1.2 * u} ${6 * u}"/>`);
      for (const span of road.spec.spans ?? []) out.push(`<path d="${path([span.from, span.to])}" fill="none" stroke="${span.kind === 'tunnel' ? '#2a211b' : '#b23a2e'}" stroke-width="${(look.wide + 3.4) * u}" stroke-opacity=".5" stroke-linecap="butt"/>`);
    }
  }
  if (has('limits')) for (const limit of spec.limits) {
    out.push(`<path d="${path(limit.points)}" fill="none" stroke="#b23a2e" stroke-width="${3 * u}" stroke-dasharray="${10 * u} ${4 * u} ${2 * u} ${4 * u}" stroke-linejoin="round"/>`);
    if (names) { const m = limit.points[limit.points.length >> 1]; out.push(`<text x="${m[0]}" y="${m[1] - 8 * u}" font-size="${11 * u}" class="wm-name" style="fill:#8a2a20" text-anchor="middle" font-weight="600">${esc(limit.name)}</text>`); }
  }
  if (has('views')) for (const p of spec.places) for (const id of p.sees ?? []) { const seen = spec.places.find((q) => q.id === id) ?? spec.relief.mesas.find((m) => m.id === id); if (seen) out.push(`<path d="M${p.x} ${p.z}L${seen.x} ${seen.z}" stroke="#2a211b" stroke-opacity=".45" stroke-width="${0.9 * u}" stroke-dasharray="${1.5 * u} ${3.5 * u}"/>`); }
  if (names && has('sights')) for (const m of spec.relief.mesas) if (m.name) out.push(`<text x="${m.x}" y="${m.z - (m.r + 30)}" font-size="${9.5 * u}" class="wm-name" text-anchor="middle" font-style="italic">${esc(m.name)}</text>`);
  const order: PlaceKind[] = ['view', 'secret', 'ruin', 'wreck', 'story', 'landmark', 'works', 'relay', 'village', 'home', 'town', 'city', 'capital'];
  for (const kind of order) for (const p of spec.places) if (p.kind === kind && has(PLACE_LOOK[kind].layer)) out.push(mark(p, u, names));
  return out.join('');
}

/** The whole sheet as one SVG, `width` pixels wide, with nothing under it. */
export function sheet(world: World, layers: ReadonlySet<string>, width: number, box: Box = world.box, more = ''): string {
  const w = box.x1 - box.x0, h = box.z1 - box.z0, u = w / width;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${Math.round((width * h) / w)}" viewBox="${box.x0} ${box.z0} ${w} ${h}">${overlay(world, layers, u)}${more}</svg>`;
}

/** A scale bar and a north arrow, bottom left. */
export function legend(box: Box, u: number): string {
  const km = [0.1, 0.2, 0.5, 1, 2, 5, 10].find((n) => (n * 1000) / u > 90) ?? 10, x = box.x0 + 26 * u, z = box.z1 - 24 * u, long = km * 1000;
  return `<g><path d="M${x} ${z}h${long}M${x} ${z - 4 * u}v${8 * u}M${x + long} ${z - 4 * u}v${8 * u}M${x + long / 2} ${z - 2.5 * u}v${5 * u}" stroke="#2a211b" stroke-width="${1.6 * u}" fill="none"/><text x="${x + long + 8 * u}" y="${z + 4 * u}" font-size="${11 * u}" class="wm-name">${km < 1 ? `${km * 1000} m` : `${km} km`}</text><path d="M${box.x1 - 30 * u} ${box.z0 + 52 * u}l${7 * u} ${-30 * u}l${7 * u} ${30 * u}l${-7 * u} ${-7 * u}Z" fill="#2a211b"/><text x="${box.x1 - 23 * u}" y="${box.z0 + 68 * u}" font-size="${11 * u}" class="wm-name" text-anchor="middle" font-weight="700">N</text></g>`;
}

export const defaultLayers = (): Set<string> => new Set(LAYERS.filter(([, , on]) => on).map(([id]) => id));
export type { WorldSpec };
