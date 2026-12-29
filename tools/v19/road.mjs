// A link of the drawn world as its driver has it, in both directions: its profile, what it shows and hides, how long nothing new comes.
//   node tools/v19/road.mjs check                              the main links, one line each way
//   node tools/v19/road.mjs sheet <from> <to> <out.png>        the strip of a link, there and back (ids of places)
//   node tools/v19/road.mjs table                              the same, as a Markdown table
//   node tools/v19/road.mjs eyes <from> <to>                   EYES for tools/v19/shots-town.mjs: the arrival at <to>, in the frame of its town
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { lib, open } from './city.mjs';

const { Routes, DRIVE, EASY, pointAt, spell } = lib;
const STEP = 20, EYE = 2, AHEAD = Math.cos((48 * Math.PI) / 180), BESIDE = Math.cos((105 * Math.PI) / 180), CLOSE = 1000, GAIN = 5.5, BRAKE = 11;
/** What stands above the ground of a place, and can be seen from afar (m). */
const TALL = { capital: 60, city: 12, home: 8, town: 16, village: 10, relay: 8, works: 45, landmark: 30, ruin: 14, wreck: 8, view: 0 };
/** Seen: it stands more than half a degree over what hides it. Read as a landmark: more than a degree (1.75 % of its distance). */
const SEEN = 0.009, NEAR = 380, QUIET = 60;

const { spec, world, cities } = open(), routes = new Routes(world);
const place = (id) => { const p = spec.places.find((one) => one.id === id); if (!p) throw new Error(`lieu inconnu : ${id}`); return p; };
const targets = [
  ...spec.places.filter((p) => TALL[p.kind] !== undefined).map((p) => {
    // A town with a plan is seen by its highest roof, from the lowest of its ground.
    const city = p.plan && cities.find((c) => c.plan.id === p.plan), high = city && [...city.buildings].sort((a, b) => b.y + b.h - (a.y + a.h))[0];
    if (!high) return { id: p.id, name: p.name, x: p.x, z: p.z, tall: TALL[p.kind], y: world.height(p.x, p.z), kind: p.kind, reach: p.radius };
    const y = Math.min(world.height(p.x, p.z), high.y);
    return { id: p.id, name: p.name, x: high.x, z: high.z, tall: high.y + high.h - y, y, kind: p.kind, reach: p.radius, beacon: high.name };
  }),
  ...(spec.relief.mesas ?? []).filter((m) => m.name).map((m) => ({ id: m.id, name: m.name, x: m.x, z: m.z, tall: m.h, y: world.height(m.x, m.z) - m.h, kind: 'mesa' })),
];

/** The trip as points every 20 m: x, z, y, the kind of road under the wheels. */
function sample(a, b) {
  const trip = routes.trip(a, b); if (!trip) throw new Error(`pas de route de ${a.name} à ${b.name}`);
  const out = [];
  for (const leg of trip.legs) {
    const span = Math.abs(leg.to - leg.from), n = Math.max(1, Math.round(span / STEP));
    for (let k = out.length ? 1 : 0; k <= n; k++) { const [x, z, y] = pointAt(leg.road, leg.from + ((leg.to - leg.from) * k) / n); out.push({ x, z, y, kind: leg.road.spec.kind, road: leg.road.spec, turn: k === 1 && out.length > 0 && out[out.length - 1].road !== leg.road.spec }); }
  }
  return out;
}
/** Distances, speeds flat out and the clock along the points, in the order given. */
function clock(points) {
  const n = points.length, v = new Float64Array(n), reach = 4;
  let s = 0;
  points.forEach((p, i) => { if (i) s += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z); p.s = s; v[i] = DRIVE[p.kind]?.top ?? 20; });
  for (let i = reach; i < n - reach; i++) {
    const a = points[i - reach], b = points[i], c = points[i + reach], ab = Math.hypot(b.x - a.x, b.z - a.z), bc = Math.hypot(c.x - b.x, c.z - b.z), ac = Math.hypot(c.x - a.x, c.z - a.z), cross = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x));
    if (cross > 1e-6) v[i] = Math.min(v[i], Math.sqrt((DRIVE[b.kind]?.grip ?? 6) * ((ab * bc * ac) / (2 * cross))));
  }
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * GAIN * (points[i].s - points[i - 1].s)));
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * BRAKE * (points[i + 1].s - points[i].s)));
  let t = 0;
  points.forEach((p, i) => { if (i) t += (p.s - points[i - 1].s) / Math.max(4, (v[i] + v[i - 1]) / 2); p.t = t; p.v = v[i]; });
  return points;
}
/** Is the top of a target in sight from the seat, over the land between? And how wide it stands, as a share of its distance. */
function sight(p, target) {
  const dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz), top = target.y + target.tall, eye = p.y + EYE;
  if (d < 60) return { d, seen: true, size: 1 };
  if (target.tall / d < SEEN) return { d, seen: false, size: 0 };
  // The highest thing between raises the line: what shows of the target is what stands above it.
  let hide = -Infinity;
  for (let k = 1, n = Math.ceil(d / 35); k < n; k++) { const f = k / n, slope = (world.height(p.x + dx * f, p.z + dz * f) - eye) / (d * f); if (slope > hide) hide = slope; }
  const size = Math.min(target.tall / d, (top - eye) / d - hide);
  return { d, seen: size >= SEEN, size };
}
/** One way: every moment something new comes to the driver. */
function drive(points, to) {
  const n = points.length, events = [], heading = (i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; };
  const bands = new Map();
  for (const target of targets) {
    let since = -Infinity, was = false, passed = false; const band = [];
    for (let i = 0; i < n; i++) {
      const p = points[i], [hx, hz] = heading(i), s = sight(p, target), front = s.d < 60 ? 1 : ((target.x - p.x) * hx + (target.z - p.z) * hz) / s.d, ahead = front > (s.d < CLOSE ? BESIDE : AHEAD), now = s.seen && ahead;
      if (now && !was && p.t - since > 12) events.push({ i, s: p.s, t: p.t, label: target.name, kind: target.id === to.id ? 'goal' : 'sight' });
      if (now) since = p.t;
      if (!passed && s.d < NEAR + (target.kind === 'mesa' ? 500 : 0) && target.id !== to.id) { passed = true; events.push({ i, s: p.s, t: p.t, label: target.name, kind: 'pass' }); }
      was = now; band.push(now ? (s.size >= 0.0175 ? 2 : 1) : 0);
    }
    if (band.some(Boolean)) bands.set(target, band);
  }
  // The road itself: a crest one comes over, a hollow one drops into, another road taken.
  for (let i = 1; i < n - 1; i++) {
    if (points[i].turn) events.push({ i, s: points[i].s, t: points[i].t, label: points[i].road.name ?? points[i].road.id, kind: 'turn' });
    const w = 22, lo = Math.max(0, i - w), hi = Math.min(n - 1, i + w); let top = true, low = true, before = Infinity, after = Infinity, beforeHigh = -Infinity, afterHigh = -Infinity;
    for (let k = lo; k <= hi; k++) { if (points[k].y > points[i].y) top = false; if (points[k].y < points[i].y) low = false; }
    for (let k = Math.max(0, i - 2 * w); k < i; k++) { before = Math.min(before, points[k].y); beforeHigh = Math.max(beforeHigh, points[k].y); }
    for (let k = i + 1; k <= Math.min(n - 1, i + 2 * w); k++) { after = Math.min(after, points[k].y); afterHigh = Math.max(afterHigh, points[k].y); }
    if (top && points[i].y - before > 10 && points[i].y - after > 10 && points[i - 1].y < points[i].y) events.push({ i, s: points[i].s, t: points[i].t, label: 'crête', kind: 'crest' });
    if (low && beforeHigh - points[i].y > 10 && afterHigh - points[i].y > 10 && points[i - 1].y > points[i].y) events.push({ i, s: points[i].s, t: points[i].t, label: 'creux', kind: 'dip' });
  }
  events.sort((a, b) => a.s - b.s);
  // The longest time with nothing new, at an easy pace.
  let quiet = 0, quietAt = 0, last = 0; const gaps = [];
  for (const e of [...events, { t: points[n - 1].t, s: points[n - 1].s }]) { const gap = (e.t - last) * EASY; if (gap > quiet) { quiet = gap; quietAt = e.s; } if (gap > QUIET) gaps.push({ from: last, to: e.t, gap, s: e.s }); last = e.t; }
  // The arrival: from how far the town is first seen, how long it hides, where it is given back.
  const goal = targets.find((t) => t.id === to.id), band = goal ? bands.get(goal) : null, total = points[n - 1].s;
  let first = -1, reveal = -1, hidden = 0;
  if (band) {
    first = band.findIndex(Boolean);
    // Once in the town it is all around, no longer ahead: the arrival is judged up to its first houses.
    let gate = points.findIndex((p) => Math.hypot(p.x - to.x, p.z - to.z) < to.radius + 150); if (gate < 0) gate = n - 1;
    let i = gate, blind = 0; while (i > 0 && (band[i] || blind < 6)) { blind = band[i] ? 0 : blind + 1; i--; }
    while (i < gate && !band[i]) i++;
    if (band[i]) { reveal = i; let j = i - 1; while (j > 0 && !band[j]) j--; hidden = first >= 0 && first < i ? (points[i].t - points[j].t) * EASY : 0; }
  }
  let steep = 0; for (let i = 1; i < n; i++) steep = Math.max(steep, Math.abs(points[i].y - points[i - 1].y) / Math.max(1, points[i].s - points[i - 1].s));
  return { points, events, bands, quiet, quietAt, gaps, total, time: points[n - 1].t, steep, first: first < 0 ? null : total - points[first].s, reveal: reveal < 0 ? null : total - points[reveal].s, hidden };
}
const km = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
const tell = (a, b, d) => `${a.name} → ${b.name} : ${km(d.total)}, ${spell(d.time)} à fond, ${spell(d.time * EASY)} tranquille · pente ${(d.steep * 100).toFixed(1)} % au plus · ${d.events.length} moments, le plus long calme ${Math.round(d.quiet)} s (vers ${km(d.quietAt)})${d.gaps.length ? `, ${d.gaps.length} calme${d.gaps.length > 1 ? 's' : ''} de plus d’une minute` : ''} · ${b.name} ${d.first === null ? 'jamais en vue avant d’y être' : `en vue à ${km(d.first)}, ${d.hidden > 1 ? `cachée ${Math.round(d.hidden)} s, ` : ''}${d.reveal === null ? 'perdue de vue avant l’entrée' : `rendue à ${km(d.reveal)}`}`}`;
const both = (a, b) => { const there = drive(clock(sample(a, b)), b), back = drive(clock(sample(b, a)), a); return { there, back }; };

const [command, ...rest] = process.argv.slice(2);
if (command === 'check') {
  const main = spec.places.filter((p) => ['capital', 'city', 'home'].includes(p.kind)), capital = main.find((p) => p.kind === 'capital');
  const pairs = rest.length ? [[place(rest[0]), place(rest[1])]] : [...main.filter((p) => p !== capital).map((p) => [capital, p]), [place('balcons'), place('port-a-sec')], ...spec.places.filter((p) => p.kind === 'town').map((p) => [capital, p])];
  for (const [a, b] of pairs) { const { there, back } = both(a, b); console.log(tell(a, b, there)); console.log(tell(b, a, back)); if (rest.length) for (const d of [there, back]) console.log(d.events.map((e) => `   ${km(e.s).padStart(8)} ${spell(e.t * EASY).padStart(9)}  ${{ sight: 'en vue', goal: 'EN VUE', pass: 'on passe', turn: 'on prend', crest: '', dip: '' }[e.kind]} ${e.label}`).join('\n'), '\n'); }
} else if (command === 'table') {
  // The same links as `check`, as rows of a Markdown table.
  const main = spec.places.filter((p) => ['capital', 'city', 'home'].includes(p.kind)), capital = main.find((p) => p.kind === 'capital');
  const pairs = [...main.filter((p) => p !== capital).map((p) => [capital, p]), ...spec.places.filter((p) => p.kind === 'town').map((p) => [capital, p])];
  const row = (a, b, d) => `| ${a.name} → ${b.name} | ${km(d.total)} | ${spell(d.time * EASY)} | ${d.events.length} | ${Math.round(d.quiet)} s | ${d.first === null ? 'jamais en vue' : `en vue à ${km(d.first)}${d.hidden > 1 ? `, cachée ${Math.round(d.hidden)} s` : ''}${d.reveal === null ? ', perdue avant l’entrée' : d.reveal !== d.first ? `, rendue à ${km(d.reveal)}` : ''}`} |`;
  console.log('| Liaison | Longueur | Tranquille | Moments | Plus long calme | Arrivée |\n|---|---:|---:|---:|---:|---|');
  for (const [a, b] of pairs) { const { there, back } = both(a, b); console.log(row(a, b, there)); console.log(row(b, a, back)); }
} else if (command === 'eyes') {
  const a = place(rest[0]), b = place(rest[1]), points = clock(sample(a, b)), total = points[points.length - 1].s, f = JSON.parse(readFileSync(`public/world/cities/${b.plan}.json`, 'utf8')).frame, eyes = {};
  const marks = (rest[2] ?? '4000,2500,1500,900,500,200').split(',').map(Number);
  marks.forEach((back, k) => {
    const i = points.findIndex((p) => p.s >= total - back), p = points[Math.max(1, i)], q = points[Math.min(points.length - 1, Math.max(1, i) + 2)], dx = q.x - p.x, dz = q.z - p.z, rx = p.x - f.origin[0], rz = p.z - f.origin[1];
    eyes[`${String(61 + k)}-arrivee-a-${back}-m`] = [Math.round(rx * f.along[0] + rz * f.along[1]), Math.round(rx * f.across[0] + rz * f.across[1]), null, [Number((dx * f.along[0] + dz * f.along[1]).toFixed(3)), Number((dx * f.across[0] + dz * f.across[1]).toFixed(3))], 0];
  });
  console.log(JSON.stringify(eyes));
} else if (command === 'sheet') {
  const a = place(rest[0]), b = place(rest[1]), out = rest[2], { there, back } = both(a, b), W = 1800, PAD = 70, H = 520, parts = [];
  const TINT = { main: '#3d3530', road: '#6b5a4c', track: '#a8763e', rail: '#555', trail: '#8a8' }, MARK = { sight: '#2f6f9a', goal: '#c0392b', pass: '#2a211b', turn: '#7a5c2e', crest: '#888', dip: '#888' };
  const strip = (d, from, to, top) => {
    const { points } = d, X = (s) => PAD + ((W - 2 * PAD) * s) / d.total, lowY = Math.min(...points.map((p) => p.y)), highY = Math.max(...points.map((p) => p.y)), base = top + H - 60, tallest = 150, Y = (y) => base - ((y - lowY) / Math.max(40, highY - lowY)) * tallest;
    parts.push(`<text x="${PAD}" y="${top + 26}" font-size="21" font-weight="700" fill="#2a211b">${from.name} → ${to.name}</text><text x="${PAD}" y="${top + 48}" font-size="14" fill="#4a3f36">${tell(from, to, d).split(' : ')[1].replace(/&/g, '&amp;')}</text>`);
    // What is in sight ahead: a line per thing, thick where it reads as a landmark.
    const seen = [...d.bands.entries()].map(([target, band]) => ({ target, band, share: band.filter(Boolean).length })).sort((p, q) => (q.target.id === to.id) - (p.target.id === to.id) || q.share - p.share).slice(0, 9);
    seen.forEach(({ target, band }, row) => {
      const y = top + 74 + row * 19;
      parts.push(`<text x="${PAD - 8}" y="${y + 4}" font-size="12" text-anchor="end" fill="${target.id === to.id ? '#c0392b' : '#2a211b'}">${target.name.replace(/&/g, '&amp;')}</text><line x1="${PAD}" y1="${y}" x2="${W - PAD}" y2="${y}" stroke="#d9cdb8" stroke-width="1"/>`);
      for (let i = 0; i < band.length; i++) if (band[i]) { let j = i; while (j + 1 < band.length && band[j + 1] === band[i]) j++; parts.push(`<line x1="${X(points[i].s).toFixed(1)}" y1="${y}" x2="${(X(points[j].s) + 1.5).toFixed(1)}" y2="${y}" stroke="${target.id === to.id ? '#c0392b' : target.kind === 'mesa' ? '#a0522d' : '#2f6f9a'}" stroke-width="${band[i] === 2 ? 9 : 3}"/>`); i = j; }
    });
    // The profile, coloured by what is under the wheels.
    parts.push(`<path d="M${X(0)},${base} ${points.map((p) => `L${X(p.s).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ')} L${X(d.total)},${base} Z" fill="#c9a37a" fill-opacity=".55"/>`);
    for (let i = 1; i < points.length; i++) parts.push(`<line x1="${X(points[i - 1].s).toFixed(1)}" y1="${Y(points[i - 1].y).toFixed(1)}" x2="${X(points[i].s).toFixed(1)}" y2="${Y(points[i].y).toFixed(1)}" stroke="${TINT[points[i].kind] ?? '#333'}" stroke-width="3"/>`);
    parts.push(`<text x="${PAD - 8}" y="${Y(highY) + 4}" font-size="12" text-anchor="end" fill="#4a3f36">${Math.round(highY)} m</text><text x="${PAD - 8}" y="${base}" font-size="12" text-anchor="end" fill="#4a3f36">${Math.round(lowY)} m</text>`);
    // The calm stretches of more than a minute, and every moment.
    for (const gap of d.gaps) { const i0 = points.findIndex((p) => p.t >= gap.from), i1 = points.findIndex((p) => p.t >= gap.to); parts.push(`<rect x="${X(points[Math.max(0, i0)].s)}" y="${base + 4}" width="${X(points[Math.max(0, i1)].s) - X(points[Math.max(0, i0)].s)}" height="7" fill="#e0a030"/><text x="${(X(points[Math.max(0, i0)].s) + X(points[Math.max(0, i1)].s)) / 2}" y="${base + 24}" font-size="11" text-anchor="middle" fill="#9a6a10">${Math.round(gap.gap)} s de calme</text>`); }
    let lane = 0, lastX = -999;
    for (const e of d.events) {
      const x = X(e.s), y = Y(points[e.i].y);
      if (e.kind === 'crest' || e.kind === 'dip') { parts.push(`<circle cx="${x}" cy="${y}" r="3.5" fill="#fff" stroke="#555"/>`); continue; }
      lane = x - lastX < 120 ? (lane + 1) % 3 : 0; lastX = x;
      parts.push(`<line x1="${x}" y1="${y}" x2="${x}" y2="${base - tallest - 16 - lane * 13}" stroke="${MARK[e.kind]}" stroke-width="1" stroke-dasharray="${e.kind === 'pass' || e.kind === 'turn' ? '' : '3 3'}"/><text x="${x + 3}" y="${base - tallest - 18 - lane * 13}" font-size="11" fill="${MARK[e.kind]}">${e.kind === 'pass' ? '● ' : e.kind === 'turn' ? '↱ ' : '👁 '}${e.label.replace(/&/g, '&amp;')}</text>`);
    }
    for (let s = 0; s <= d.total; s += d.total > 16000 ? 2000 : 1000) parts.push(`<line x1="${X(s)}" y1="${base}" x2="${X(s)}" y2="${base + 5}" stroke="#2a211b"/><text x="${X(s)}" y="${base + 42}" font-size="12" text-anchor="middle" fill="#2a211b">${s / 1000} km</text>`);
  };
  strip(there, a, b, 10); strip(back, b, a, 10 + H);
  const beats = [...new Set(there.points.map((p) => p.road))].filter((road) => road.beats?.length).map((road) => `${road.name} : ${road.beats.join(' · ')}`);
  beats.forEach((line, k) => parts.push(`<text x="${PAD}" y="${2 * H + 34 + k * 20}" font-size="13" fill="#4a3f36">${line.replace(/&/g, '&amp;').slice(0, 250)}</text>`));
  parts.push(`<text x="${W - PAD}" y="${2 * H + 34}" font-size="12" text-anchor="end" fill="#4a3f36">trait épais : lisible comme repère (plus d’un degré) · trait fin : visible · 👁 entre en vue · ● on y passe · ↱ on change de route</text>`);
  const tall = 2 * H + 50 + beats.length * 20;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${tall}" font-family="DejaVu Sans, Arial, sans-serif"><rect width="100%" height="100%" fill="#f5ead6"/>${parts.join('')}</svg>`)).png().toFile(out);
  console.log(out); console.log(tell(a, b, there)); console.log(tell(b, a, back));
} else console.log('node tools/v19/road.mjs check [from to] | sheet <from> <to> <out.png> | eyes <from> <to> [marks]');
