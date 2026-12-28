/** What tools/build-canton.mjs needs, in one piece. Nothing of it goes in the game. */
import { sunDirection } from '../sun';
import { CantonLand } from './land';
import { BOUNDS, GRID, LOOKOUTS, MESAS, PLACES, RAMPS } from './plan';

export { createRealm, parseConfig } from '../realm';
export { GRID, REALM } from './plan';
export { carve, shade } from './relief';
export { buildRoads } from './roadworks';
export { CantonLand, fold, foldLayer, open } from './land';

const encode = (v: number) => 255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2);
/** The relief as from a plane, late in the afternoon, and over it the roads and the names. `step`: m of one point. */
export function drawMap(land: CantonLand, step: number, whole = false): { pixels: Uint8Array; size: [number, number]; svg: string } {
  const { x0, x1, z0, z1 } = whole ? { x0: GRID.x0, x1: GRID.x0 + GRID.size * GRID.cell, z0: GRID.z0, z1: GRID.z0 + GRID.size * GRID.cell } : BOUNDS, W = Math.round((x1 - x0) / step), H = Math.round((z1 - z0) / step), pixels = new Uint8Array(W * H * 3), rgb = new Float32Array(3), sun = sunDirection(16.2);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i * step, z = z0 + j * step, h = land.height(x, z, step), nx = land.height(x - step, z, step) - land.height(x + step, z, step), nz = land.height(x, z - step, step) - land.height(x, z + step, step), long = Math.hypot(nx, 2 * step, nz), up = (2 * step) / long;
    land.color(x, z, h, Math.min(1, Math.max(0, (0.84 - up) / 0.2)), rgb, 0);
    const [from, to] = land.daytime(x, z), lit = 16.2 > from && 16.2 < to ? 1 : 0, light = (0.3 + 0.95 * lit * Math.max(0, (nx * sun.x + 2 * step * sun.y + nz * sun.z) / long)) * (0.55 + 0.45 * land.sky(x, z)) * 1.35, k = (j * W + i) * 3;
    pixels[k] = encode(rgb[0] * light * (0.95 + 0.05 * lit)); pixels[k + 1] = encode(rgb[1] * light); pixels[k + 2] = encode(rgb[2] * light * (1.35 - 0.35 * lit));
  }
  const px = (x: number) => ((x - x0) / step).toFixed(1), pz = (z: number) => ((z - z0) / step).toFixed(1), LOOK = { main: ['#3b3330', 5.5, '#f0c25a', 1.2], road: ['#3b3330', 4, '#efe2c8', 1], track: ['#6b4327', 2.4, '', 0], rail: ['#2c2622', 2, '', 0] } as const;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="position:absolute;left:0;top:0" font-family="'Barlow Condensed','Arial Narrow',sans-serif">`;
  for (const pass of [0, 1]) for (const { kind, count, x, z, spans, plan } of [...land.roads.lines].reverse()) {
    const [ink, wide, center, thin] = LOOK[kind], path = (a: number, b: number) => { let d = ''; for (let k = a; k <= b; k += 1) d += `${k === a ? 'M' : 'L'}${px(x[k])} ${pz(z[k])}`; return d; };
    if (!pass) svg += `<path d="${path(0, count - 1)}" fill="none" stroke="${ink}" stroke-width="${wide}" ${kind === 'rail' ? 'stroke-dasharray="5 3"' : ''} stroke-linejoin="round"/>`;
    else { if (center) svg += `<path d="${path(0, count - 1)}" fill="none" stroke="${center}" stroke-width="${thin}"/>`; for (const [n, [a, b]] of spans.entries()) svg += `<path d="${path(a, b)}" fill="none" stroke="${plan.spans![n].kind === 'tunnel' ? '#8b2f1f' : '#f7efe0'}" stroke-width="7" ${plan.spans![n].kind === 'tunnel' ? 'stroke-dasharray="4 3"' : ''}/>`; }
  }
  for (const r of RAMPS) svg += `<circle cx="${px(r.x)}" cy="${pz(r.z)}" r="6" fill="#e9a34b" stroke="#3b2417" stroke-width="2"/>`;
  for (const l of LOOKOUTS) svg += `<path d="M${px(l.x)} ${pz(l.z)}m-7 0a7 7 0 1 1 14 0" fill="none" stroke="#fff6e0" stroke-width="3"/>`;
  const label = (x: number, z: number, text: string, size: number, ink = '#2a1a12') => `<text x="${px(x)}" y="${pz(z)}" dx="12" dy="${size / 3}" font-size="${size}" font-weight="700" fill="${ink}" stroke="#f7ead0" stroke-width="4" paint-order="stroke">${text}</text>`;
  for (const p of PLACES) svg += `<circle cx="${px(p.x)}" cy="${pz(p.z)}" r="${p.kind === 'town' ? 10 : 7}" fill="${p.kind === 'home' ? '#49a696' : p.kind === 'story' ? '#8457a0' : '#b5402c'}" stroke="#fff6e0" stroke-width="2.5"/>${label(p.x, p.z, p.name, p.kind === 'town' ? 40 : 24)}`;
  return { pixels, size: [W, H], svg: svg + '</svg>' };
}

/** What one must know before driving: slopes, bends, how much rock is over the tunnels, and what shows from the look-outs. */
export function report(land: CantonLand): string {
  const out: string[] = [];
  for (const r of land.roads.lines) {
    let steepest = 0, tight = Infinity, deep = 0, high = 0;
    for (let k = 2; k < r.count - 2; k++) {
      steepest = Math.max(steepest, Math.abs(r.y[k + 1] - r.y[k]) / (r.s[k + 1] - r.s[k]));
      const a = Math.atan2(r.x[k] - r.x[k - 2], r.z[k] - r.z[k - 2]), b = Math.atan2(r.x[k + 2] - r.x[k], r.z[k + 2] - r.z[k]), turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
      if (turn > 1e-4) tight = Math.min(tight, (r.s[k + 1] - r.s[k - 1]) / turn);
      const gap = land.relief(r.x[k], r.z[k]) - r.y[k];
      if (!r.spanAt(k)) { deep = Math.max(deep, gap); high = Math.max(high, -gap); }
    }
    out.push(`${r.id.padEnd(20)} ${r.kind.padEnd(5)} ${(r.long / 1000).toFixed(2)} km  pente ${(steepest * 100).toFixed(1)} %  virage ${tight.toFixed(0)} m  déblai ${deep.toFixed(0)} m  remblai ${high.toFixed(0)} m`);
    for (const [n, [a, b]] of r.spans.entries()) { const plan = r.plan.spans![n], gaps = Array.from({ length: b - a + 1 }, (_, k) => land.relief(r.x[a + k], r.z[a + k]) - r.y[a + k]); out.push(`   ${plan.id} : ${(r.s[b] - r.s[a]).toFixed(0)} m, sol ${gaps.map((g) => g.toFixed(0)).join(' ')}`); }
  }
  // A line of sight, from the eyes of a driver to the head of what is looked at.
  const heads = new Map<string, [number, number, number]>([...MESAS.map((m) => [m.id, [m.x, m.z, land.relief(m.x, m.z) - 6]] as [string, [number, number, number]]), ...PLACES.map((p) => [p.id, [p.x, p.z, p.id === 'corolle' ? 118 : p.id === 'port-a-sec' ? 38 : p.id === 'balcons' ? 110 : p.id === 'barrage' ? 95 : land.height(p.x, p.z) + 11]] as [string, [number, number, number]])]);
  for (const l of LOOKOUTS) { const eye = Math.max(land.height(l.x, l.z), ...land.roads.around(l.x, l.z).filter((o) => o.gap < o.road.half).map((o) => o.y)) + 2.4; out.push(`${l.name} : ${l.sees.map((id) => { const [x, z, y] = heads.get(id)!, own = MESAS.find((m) => m.id === id), far = Math.hypot(x - l.x, z - l.z) - (own ? own.r * (own.long ?? 1.15) : 0); let over = Infinity; for (let d = 40; d < far - 60; d += 12) { const t = d / far; over = Math.min(over, eye + (y - eye) * t - land.height(l.x + (x - l.x) * t, l.z + (z - l.z) * t)); } return `${id} ${over > 0 ? 'vu' : 'CACHÉ'} (${over.toFixed(0)} m, à ${(far / 1000).toFixed(1)} km)`; }).join(', ')}`); }
  return out.join('\n');
}
