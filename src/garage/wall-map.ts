import { paint, PAPER, type Desert, type Realm, REGION_NAMES } from '../realm';

export const SHEET = { w: 1536, h: 1024 };
const INK = '#4b2f26', RED = '#a63c29', BLUE = '#2f6f86', FACE = '"Barlow Condensed", sans-serif', PIECE = 32; // points a side: a few ms
const PAINTS: Record<Desert, string> = { sahara: '#e0b65c', mojave: '#d59a63', outback: '#b9603f', atacama: '#e6dbcf', namib: '#c97a55', arizona: '#c4764d' };
/** `here`: where the garage stands, in the realm. `known`: places Pete has been to, all of them if missing. */
export interface MapNotes { here?: { x: number; z: number }; known?(id: string): boolean }

/** The great map over the bench: the relief in watercolour, the roads in ink. Drawn little by little: `onChange` after each piece. */
export async function wallMap(realm: Realm | null, notes: MapNotes = {}, sheet = document.createElement('canvas'), onChange: () => void = () => {}, gone: () => boolean = () => false): Promise<HTMLCanvasElement> {
  Object.assign(sheet, { width: SHEET.w, height: SHEET.h });
  const c = sheet.getContext('2d')!;
  await Promise.all(['600 30px', '700 30px'].map((font) => document.fonts.load(`${font} ${FACE}`)));
  c.fillStyle = `rgb(${PAPER.join()})`;
  c.fillRect(0, 0, SHEET.w, SHEET.h);
  const text = (words: string, x: number, y: number, size: number, tint = INK, align: CanvasTextAlign = 'center', halo = 5) => {
    c.font = `${size > 30 ? 700 : 600} ${size}px ${FACE}`;
    c.textAlign = align;
    c.lineJoin = 'round';
    if (halo) { c.lineWidth = halo; c.strokeStyle = `rgb(${PAPER.join(' ')} / 0.8)`; c.strokeText(words, x, y); }
    c.fillStyle = tint;
    c.fillText(words, x, y);
  };
  const frame = () => {
    c.strokeStyle = INK;
    c.lineWidth = 3; c.strokeRect(22, 22, SHEET.w - 44, SHEET.h - 44);
    c.lineWidth = 1; c.strokeRect(30, 30, SHEET.w - 60, SHEET.h - 60);
    // Folded in eight for years.
    for (const x of [0.25, 0.5, 0.75]) fold(x * SHEET.w, 0, 14, SHEET.h);
    fold(0, SHEET.h / 2, SHEET.w, 14);
  };
  const fold = (x: number, y: number, w: number, h: number) => { const g = w < h ? c.createLinearGradient(x - w, 0, x + w, 0) : c.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, 'rgb(75 47 38 / 0)'); g.addColorStop(0.48, 'rgb(75 47 38 / 0.13)'); g.addColorStop(0.52, 'rgb(255 246 222 / 0.3)'); g.addColorStop(1, 'rgb(255 246 222 / 0)'); c.fillStyle = g; c.fillRect(w < h ? x - w : x, w < h ? y : y - h, w < h ? 2 * w : w, w < h ? h : 2 * h); };
  const pin = (x: number, y: number) => {
    c.fillStyle = 'rgb(40 20 15 / 0.35)'; c.beginPath(); c.ellipse(x + 9, y + 5, 13, 6, 0.4, 0, 7); c.fill();
    c.strokeStyle = '#ddd2bd'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y - 20); c.stroke();
    c.fillStyle = RED; c.beginPath(); c.arc(x - 4, y - 27, 12, 0, 7); c.fill();
    c.fillStyle = '#e59a84'; c.beginPath(); c.arc(x - 8, y - 31, 3.5, 0, 7); c.fill();
  };
  const rose = (x: number, y: number, r: number) => { for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, long = k % 2 ? r * 0.55 : r; c.fillStyle = k ? INK : RED; c.beginPath(); c.moveTo(x + Math.sin(a) * long, y - Math.cos(a) * long); c.lineTo(x + Math.sin(a + 0.5) * r * 0.2, y - Math.cos(a + 0.5) * r * 0.2); c.lineTo(x + Math.sin(a - 0.5) * r * 0.2, y - Math.cos(a - 0.5) * r * 0.2); c.fill(); } text('N', x, y - r - 9, 28); };

  if (!realm) {
    // What everybody knows by heart: six deserts around a city.
    const rest = Object.keys(PAINTS) as Desert[];
    rest.forEach((desert, k) => {
      const a = (k / 6) * Math.PI * 2 + 0.3, x = SHEET.w / 2 + Math.cos(a) * 430, y = SHEET.h / 2 + Math.sin(a) * 275;
      c.fillStyle = PAINTS[desert];
      for (let layer = 0; layer < 4; layer++) { c.globalAlpha = 0.42; c.beginPath(); for (let n = 0; n <= 40; n++) { const t = (n / 40) * Math.PI * 2, r = 1 + 0.1 * Math.sin(t * 3 + k * 2 + layer) + 0.07 * Math.sin(t * 7 + k + layer * 2); c.lineTo(x + Math.cos(t) * 285 * r, y + Math.sin(t) * 205 * r); } c.fill(); }
      c.globalAlpha = 1;
      c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(SHEET.w / 2, SHEET.h / 2); c.quadraticCurveTo((x + SHEET.w / 2) / 2 + 60, (y + SHEET.h / 2) / 2 - 40, x, y + 30); c.stroke(); c.setLineDash([]);
      text(REGION_NAMES[desert], x, y - 10, 46);
    });
    text('La Corolle', SHEET.w / 2, SHEET.h / 2 - 34, 52, RED);
    pin(SHEET.w / 2, SHEET.h / 2 + 24);
    rose(SHEET.w - 120, SHEET.h - 130, 58);
    frame();
    onChange();
    return sheet;
  }

  const { width, height } = realm.config, scale = Math.min((SHEET.w - 150) / width, (SHEET.h - 110) / height), step = 2 / scale; // two points of the sheet for one of the relief
  const mx = SHEET.w / 2, my = SHEET.h / 2, at = (x: number, z: number): [number, number] => [mx + x * scale, my + z * scale];
  const small = document.createElement('canvas');
  Object.assign(small, { width: Math.ceil(SHEET.w / 2), height: Math.ceil(SHEET.h / 2) });
  const s = small.getContext('2d')!, buffer = new Uint8ClampedArray(PIECE * PIECE * 4), image = new ImageData(buffer, PIECE);
  for (let v = 0; v < small.height; v += PIECE) for (let u = 0; u < small.width; u += PIECE) {
    paint(realm, (u - mx / 2) * step, (v - my / 2) * step, step, PIECE, 'relief', buffer);
    s.putImageData(image, u, v);
    await new Promise((next) => setTimeout(next, 4));
    if (gone()) return sheet;
  }
  c.drawImage(small, 0, 0, small.width * 2, small.height * 2);
  onChange();
  await new Promise((next) => setTimeout(next, 30));

  for (const way of realm.ways) {
    if (way.kind === 'lane') continue;
    c.beginPath();
    for (let k = 0; k < way.points.length; k += 3 * 5) c.lineTo(...at(way.points[k], way.points[k + 1]));
    c.lineTo(...at(way.points[way.points.length - 3], way.points[way.points.length - 2]));
    c.setLineDash(way.kind === 'track' ? [7, 5] : way.kind === 'rail' ? [3, 5] : []);
    if (way.kind === 'highway') { c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#e9b45c'; c.lineWidth = 3; c.stroke(); continue; }
    c.strokeStyle = way.kind === 'pipe' ? BLUE : INK;
    c.lineWidth = way.kind === 'road' ? 2.6 : way.kind === 'pipe' ? 2.2 : 1.5;
    c.globalAlpha = way.kind === 'track' ? 0.65 : 0.9;
    c.stroke();
    c.globalAlpha = 1;
  }
  c.setLineDash([]);
  const taken: [number, number, number, number][] = [];
  // The name of each desert, in its middle.
  const middle = new Map<Desert, [x: number, z: number, n: number]>();
  for (let z = -height / 2; z < height / 2; z += height / 24) for (let x = -width / 2; x < width / 2; x += width / 24) { if (!realm.inside(x, z)) continue; const own = realm.regionAt(x, z), sum = middle.get(own) ?? [0, 0, 0]; middle.set(own, [sum[0] + x, sum[1] + z, sum[2] + 1]); }
  for (const [desert, [x, z, n]] of middle) { const [u, v] = at(x / n, z / n); const name = REGION_NAMES[desert].toUpperCase(); c.globalAlpha = 0.8; text(name, u, v, 40, INK, 'center', 7); c.globalAlpha = 1; const w = c.measureText(name).width; taken.push([u - w / 2, v - 34, w, 40]); }
  const known = notes.known ?? (() => true);
  const free = (x: number, y: number, w: number, h: number) => !taken.some(([a, b, p, q]) => x < a + p && a < x + w && y < b + q && b < y + h);
  for (const category of ['capital', 'city', 'town', 'village', 'relay'] as const) for (const place of realm.places) {
    if (place.category !== category || !known(place.id)) continue;
    const [x, y] = at(place.x, place.z), r = { capital: 13, city: 10, town: 7, village: 5, relay: 4 }[category], size = { capital: 44, city: 36, town: 27, village: 21, relay: 0 }[category];
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = category === 'relay' ? BLUE : category === 'capital' ? RED : '#f3e6c8'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    if (!size) continue;
    c.font = `${size > 30 ? 700 : 600} ${size}px ${FACE}`;
    const w = c.measureText(place.name).width;
    for (const [dx, dy] of [[r + 8, size * 0.35], [-w - r - 8, size * 0.35], [-w / 2, -r - 9], [-w / 2, r + size * 0.85]]) if (free(x + dx, y + dy - size, w, size * 1.1) && x + dx > 40 && x + dx + w < SHEET.w - 40) { taken.push([x + dx, y + dy - size, w, size * 1.1]); text(place.name, x + dx, y + dy, size, category === 'capital' ? RED : INK, 'left'); break; }
  }
  if (notes.here) pin(...at(notes.here.x, notes.here.z));
  rose(96, SHEET.h - 118, 46);
  const five = 5000 * scale;
  c.fillStyle = INK; c.fillRect(170, SHEET.h - 74, five, 7); c.fillStyle = '#f3e6c8'; c.fillRect(172 + five / 2, SHEET.h - 72, five / 2 - 4, 3);
  text('5 km', 170 + five / 2, SHEET.h - 86, 24);
  frame();
  onChange();
  return sheet;
}
