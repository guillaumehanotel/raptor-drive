import { FURNITURE, ROADS } from '../canton/plan';
import { FOLD, foldOf, JOBS, REGIONS, SHEET, SPOTS, spotOf, type RegionId, type Spot } from './data';
import { arrow, CIRCLE, drawingOf, JOB, JUMP, QUESTION, RING, SIGNS, STAMP, VIEW, type Crayon } from './drawings';
import { dice, line, seedOf, sketch, smooth, widthOf, write } from './letters';
import type { Save } from './save';

/** What Pete adds to the printed sheet, as one drawing made again at each opening. One unit is 10 m; what is in `.mark` is in points of the screen. */
export const UNIT = 10;
export const ux = (x: number): number => (x - SHEET.x0) / UNIT;
export const uy = (z: number): number => (z - SHEET.z0) / UNIT;
export const PANEL = { w: FOLD.w / UNIT, h: FOLD.h / UNIT } as const;

const TONES: Record<Crayon | 'lead' | 'stamp', [color: string, hole: number]> = { lead: ['#3f3a40', 0.42], red: ['#c4392a', 0.5], blue: ['#2f55a4', 0.5], green: ['#5b8a5a', 0.55], yellow: ['#dd9d34', 0.55], brown: ['#8a5a3e', 0.55], stamp: ['#7c2436', 0.36] };
/** Pencil, crayons and stamp do not cover the paper whole: a small tile of grain for each, made once. */
export function grains(): string {
  const canvas = document.createElement('canvas'), size = canvas.width = canvas.height = 96, page = canvas.getContext('2d')!, next = dice(11);
  let out = '';
  for (const [name, [color, hole]] of Object.entries(TONES)) {
    const image = page.createImageData(size, size), [r, g, b] = [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16)), coarse = Array.from({ length: 24 * 24 }, () => next());
    for (let k = 0; k < size * size; k++) { const x = k % size, y = Math.floor(k / size), soft = coarse[(Math.floor(y / 4) % 24) * 24 + (Math.floor((x + y * 0.5) / 4) % 24)], v = 0.55 * next() + 0.45 * soft; image.data.set([r, g, b, 255 * Math.min(1, Math.max(0, (v - hole * 0.55) * 4 + 0.35))], k * 4); }
    page.putImageData(image, 0, 0);
    out += `<pattern id="ink-${name}" width="48" height="48" patternUnits="userSpaceOnUse"><image href="${canvas.toDataURL()}" width="48" height="48"/></pattern>`;
  }
  return out;
}

const f = (v: number) => v.toFixed(1);
/** Two lines when it is long. */
export function wrap(name: string, most = 17): string[] {
  if (name.length <= most) return [name];
  const words = name.split(' '); let best = [name], score = Infinity;
  for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '), v = Math.max(a.length, b.length); if (v < score) [best, score] = [[a, b], v]; }
  return best;
}
const LETTER = 9.6;
/** A label of the depot: gummed paper, a red rule, the name typed. */
function label(name: string, side: Spot['tag'], seed: number, away: number): string {
  const rows = wrap(name), next = dice(seed), pen = { size: LETTER, slab: 0.9, track: 0.2 }, w = Math.max(...rows.map((one) => widthOf(one, pen))) + 19, h = rows.length * 15 + 8;
  const x = side === 'e' ? away : side === 'w' ? -away - w : -w / 2, y = side === 'n' ? -away * 0.86 - h : side === 's' ? away * 0.76 : -h / 2 + 2, cut = () => f((next() - 0.5) * 1.6), turn = f((next() - 0.5) * 5);
  const box = `M${f(x)} ${f(y)}l${f(w)} ${cut()}l${cut()} ${f(h)}l${f(-w)} ${cut()}Z`;
  return `<g class="label" transform="rotate(${turn} ${f(x + w / 2)} ${f(y + h / 2)})"><path d="${box}" transform="translate(1.4 2.4)" fill="#3a2416" opacity="0.4"/><path d="${box}" fill="#fbf4e1"/><path d="M${f(x + 3)} ${f(y + 3)}h${f(w - 6)}v${f(h - 6)}h${f(6 - w)}Z" fill="none" stroke="#b83a27" stroke-width="1.1"/><path d="${rows.map((one, k) => write(one, { ...pen, x: x + w / 2, y: y + 13.4 + 1.4 + k * 15, anchor: 'middle' })).join('')}" fill="none" stroke="#33261f" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="round" pathLength="1"/></g>`;
}
/** Pencil, over a place where the print was rubbed out a little. */
function aside(text: string, x: number, y: number, seed: number, { ink = 'lead', struck = false, size = 11 } = {}): string {
  const rows = wrap(text, 15), turn = f((dice(seed + 5)() - 0.5) * 9), w = Math.max(...rows.map((one) => widthOf(one, { size })));
  let out = `<g class="aside" transform="translate(${f(x)} ${f(y < 0 ? y - (rows.length - 1) * 15 : y)}) rotate(${turn})"><rect class="rubbed" x="${f(-w / 2 - 5)}" y="-13.500" width="${f(w + 10)}" height="${rows.length * 15 + 4}" rx="7"/>`;
  for (const [k, one] of rows.entries()) { out += `<path class="lead" pathLength="1" style="stroke:url(#ink-${ink})" d="${write(one, { size, y: k * 15, anchor: 'middle', shake: 1, seed: seed + k })}"/>`; if (struck) out += `<path class="lead" pathLength="1" d="${sketch(`M${f(-w / 2 - 3)} ${f(k * 15 - 4)}L${f(w / 2 + 3)} ${f(k * 15 - 6)}`, seed + k, 0.5, true)}"/>`; }
  return `${out}</g>`;
}

/** The roads once and for all: their soft line in units, and how long. */
const WAYS = new Map(ROADS.map(({ id, kind, points }) => [id, { kind, points: smooth(points.map(([x, z]) => [ux(x), uy(z)] as const), 8) }]));
/** Part of a way, `from` and `to` 0..1 of its length. */
function stretch(points: readonly (readonly [number, number])[], from: number, to: number, beside = 0): string {
  let long = 0; const sums = points.map((p, k) => (long += k ? Math.hypot(p[0] - points[k - 1][0], p[1] - points[k - 1][1]) : 0));
  const part = points.filter((_, k) => sums[k] >= from * long && sums[k] <= to * long);
  return line(beside ? part.map(([x, y], k) => { const a = part[Math.max(0, k - 2)], b = part[Math.min(part.length - 1, k + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * beside, y + ((b[0] - a[0]) / l) * beside] as const; }) : part);
}
/** Share of a way at the place closest to one. */
export function shareAt(id: string, x: number, z: number): { t: number; gap: number } {
  const way = WAYS.get(id)!.points, px = ux(x), py = uy(z); let long = 0, at = 0, gap = Infinity;
  for (let k = 1; k < way.length; k++) { const [ax, ay] = way[k - 1], dx = way[k][0] - ax, dy = way[k][1] - ay, l = Math.hypot(dx, dy) || 1e-6, t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (l * l))), d = Math.hypot(ax + dx * t - px, ay + dy * t - py); if (d < gap) { gap = d; at = long + l * t; } long += l; }
  return { t: at / long, gap: gap * UNIT };
}
export const TRACKS: readonly string[] = ROADS.filter(({ kind }) => kind === 'track').map(({ id }) => id);

/** The places of a region, and how many are known. The help comes late: three quarters found, not all. */
export function tally(save: Save, region: RegionId): { all: Spot[]; found: number; missing: Spot[]; help: boolean } {
  const all = SPOTS.filter((one) => one.region === region), missing = all.filter(({ id }) => save.level(id) < 2), found = all.length - missing.length;
  return { all, found, missing, help: missing.length > 0 && found >= all.length * 0.8 };
}
/** Is this part of the sheet unfolded? */
export const opened = (sheet: { west: number; south: number }, x: number, z: number): boolean => { const need = foldOf(x, z); return need.west <= sheet.west && need.south <= sheet.south; };

export interface Pose { x: number; z: number; heading: number }
/** The whole of it. `fresh`: what changed since the map was last open is drawn before the eyes of the player. */
export function draw(save: Save, sheet: { west: number; south: number }, pose: Pose | null, fresh: ReadonlySet<string>): string {
  let out = '';
  const mark = (x: number, z: number, body: string, more = '') => { out += `<g transform="translate(${f(ux(x))} ${f(uy(z))})"><g class="mark ${more}">${body}</g></g>`; };
  // The water that was brought back: blue crayon along the road, from place to place.
  for (const [id, pieces] of PIPES) if (save.level(id) >= 5) for (const [road, from, to] of pieces) out += `<path class="main${fresh.has(id) ? ' fresh" pathLength="1' : ''}" d="${stretch(WAYS.get(road)!.points, Math.min(from, to), Math.max(from, to), 7.5)}"/>`;
  // The tracks were never printed: he draws those he drives.
  for (const id of TRACKS) { const own = save.trail(id); if (own) out += `<path class="trail" d="${stretch(WAYS.get(id)!.points, own[0], own[1])}"/>`; }
  // The help: where to look, not what for.
  for (const { id } of REGIONS) {
    const { missing, help } = tally(save, id);
    if (help) for (const spot of missing) if (!save.level(spot.id) && opened(sheet, spot.x, spot.z)) { const next = dice(seedOf(spot.id)), x = spot.x + (next() - 0.5) * 700, z = spot.z + (next() - 0.5) * 700; out += `<g transform="translate(${f(ux(x))} ${f(uy(z))})"><path d="${sketch('M4 -56C-40 -60 -62 -28 -58 8C-52 48 -8 62 24 50C60 36 66 -8 48 -36C34 -58 0 -64 -24 -54C-52 -42 -66 -4 -50 26', seedOf(spot.id), 1.6)}" fill="none" stroke="url(#ink-lead)" stroke-linecap="round" style="stroke-width:calc(1.8px * var(--p))"/><g class="mark"><path class="lead" transform="scale(0.9)" d="${QUESTION}"/></g></g>`; }
  }
  // The small things first: they go under the rest.
  const shown = SPOTS.filter(({ x, z }) => opened(sheet, x, z)).sort((a, b) => a.z - b.z);
  for (const spot of shown) {
    const level = save.level(spot.id), seed = seedOf(spot.id), news = fresh.has(spot.id) ? ' fresh' : '';
    if (!level || spot.kind === 'place') continue;
    if (level === 1) { mark(spot.x, spot.z, `<path class="lead" pathLength="1" transform="scale(0.8)" d="${QUESTION}"/>`, `small${news}`); continue; }
    if (spot.kind === 'sight') { const [ax, ay] = spot.aside, w = widthOf(spot.note, { size: 11 }) / 2, side = Math.abs(ay) > 30 ? 0 : 1; mark(spot.x, spot.z, `<g class="aside"><path class="lead" pathLength="1" d="${arrow(side ? ax - Math.sign(ax) * (w + 7) : ax, side ? ay - 4 : ay + (ay > 0 ? -16 : 7), 0, 0, seed)}"/></g>${aside(spot.note, ax, ay, seed)}`, `sight${news}`); continue; }
    const own = spot.kind === 'view' ? VIEW : JUMP, best = save.best(spot.id.replace('jump.', ''));
    mark(spot.x, spot.z, `<path class="lead" pathLength="1" style="stroke-width:2" d="${own}"/>${spot.note && (level >= 3 || best !== null) ? aside(spot.note, spot.aside[0], spot.aside[1] + 6, seed) : ''}`, `small${news}`);
  }
  for (const spot of shown) {
    const level = save.level(spot.id), seed = seedOf(spot.id), news = fresh.has(spot.id) ? 'fresh' : '', [x, z] = spot.desk ?? [spot.x, spot.z];
    if (!level || spot.kind !== 'place') continue;
    if (level === 1) { mark(x, z, `<path class="lead" pathLength="1" d="${QUESTION}"/>`, news); continue; }
    const drawing = level >= 3 ? drawingOf(spot.id) : null, away = save.followed === spot.id ? 41 : drawing ? 34 : 20;
    let body = '';
    if (drawing) {
      body += '<ellipse class="rubbed" rx="33" ry="25" cy="-3" style="opacity:.78"/>';
      if (level >= 5) for (const [crayon, path] of drawing.paint) body += `<path d="${path}" fill="url(#ink-${crayon})"/>`;
      body += `<path class="lead" pathLength="1" d="${drawing.lines}"/>`;
    } else body += `<path class="lead" pathLength="1" style="stroke-width:2.1" d="${CIRCLE}"/>`;
    let word = spot.desk ? '' : label(spot.name, spot.tag, seed, away); // the town is printed in large letters: nothing to glue
    const after = level >= 5 && spot.after, [ax, ay] = spot.aside, down = Math.sign(ay) || 1;
    if (spot.note && level >= 2) word += aside(spot.note, ax, drawing ? ay : ay * 0.86, seed, { struck: !!after }) + (after ? aside(after, ax + 4, ay + down * 18, seed + 9, { ink: 'blue' }) : '');
    // The postmark, across a corner of the drawing.
    if (level >= 4) { const flip = spot.tag === 'e' ? -1 : 1, turn = f((dice(seed + 3)() - 0.6) * 34); word += `<g class="stamp" transform="translate(${flip * 31} ${spot.tag === 'n' ? -5 : -13}) rotate(${turn})"><path d="${STAMP.rings}" fill="none" stroke="url(#ink-stamp)" stroke-width="1.9"/><path d="${STAMP.waves}" transform="scale(${flip} 1)" fill="none" stroke="url(#ink-stamp)" stroke-width="1.5"/><path d="${write('42', { size: 9.5, y: 4.8, anchor: 'middle', slab: 1.1 })}" fill="none" stroke="url(#ink-stamp)" stroke-width="1.9"/></g>`; }
    mark(x, z, `${body}<g class="word">${word}</g>`, news);
  }
  // A letter where somebody waits.
  for (const job of JOBS) { const state = save.job(job.id), spot = spotOf(job.at); if (!spot || !state || state === 'done' || !opened(sheet, spot.x, spot.z)) continue; const [x, z] = spot.desk ?? [spot.x, spot.z], side = spot.tag === 'e' || spot.tag === 'w' && save.level(spot.id) < 4 ? -1 : 1; mark(x, z, `<g transform="translate(${side * -30} ${spot.tag === 'n' ? 12 : -20}) rotate(${job.side ? 9 : -9})"><path d="${JOB}" transform="translate(1.2 2.2)" fill="#3a2416" opacity="0.4"/><path d="${JOB}" fill="${job.side ? '#fbf4e1' : '#eebf57'}" stroke="#33261f" stroke-width="1.6" stroke-linejoin="round"/>${state === 'taken' ? '<circle cy="1.500" r="3.200" fill="#b83a27"/>' : ''}</g>`, fresh.has(job.id) ? 'fresh' : ''); }
  for (const one of save.marks) if (opened(sheet, one.x, one.z)) mark(one.x, one.z, `<path d="${SIGNS[one.sign]}" fill="none" stroke="url(#ink-red)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`);
  const aim = target(save);
  if (aim && opened(sheet, aim.x, aim.z)) { const [x, z] = aim.desk ?? [aim.x, aim.z]; mark(x, z, `<path class="ring" d="${RING}" transform="scale(1.42 1.24)" fill="none" stroke="url(#ink-red)" stroke-width="2.7" stroke-linecap="round"/>`); }
  if (pose && opened(sheet, pose.x, pose.z)) mark(pose.x, pose.z, hat(pose.heading));
  return out;
}
/** His hat, from above, and the spine stuck in its brim: it points where he looks. */
function hat(heading: number): string {
  const turn = f((-heading * 180) / Math.PI);
  return `<g><ellipse cx="3" cy="5" rx="17" ry="15" fill="#2b1810" opacity="0.42"/><g transform="rotate(${turn})"><path d="M-3.400 13L0 33L3.400 13Z" fill="#7ea04a" stroke="#2b1c14" stroke-width="1.7" stroke-linejoin="round"/></g><path d="M0 -15C10 -16 18 -8 17 1C16 10 8 15 -1 15C-11 15 -18 8 -17 -1C-16 -9 -9 -14 0 -15Z" fill="#7a4a2c" stroke="#2b1c14" stroke-width="1.8"/><path d="M-13 -3C-12 -9 -6 -12 1 -12" fill="none" stroke="#a5703f" stroke-width="2" stroke-linecap="round"/><ellipse rx="9.500" ry="8" fill="#8d5834" stroke="#2b1c14" stroke-width="1.6"/><path d="M-6 0C-2 -3 3 -3 6 0" fill="none" stroke="#4d2c1a" stroke-width="2.2" stroke-linecap="round"/><g transform="translate(9 -7)"><circle r="2.900" cx="2" cy="1" fill="#e0607f"/><circle r="2.900" cx="-2" cy="1" fill="#e0607f"/><circle r="2.900" cy="-2" fill="#e97f98"/><circle r="1.500" fill="#f0c25a"/></g></g>`;
}
/** What is followed: a place, or a mark. */
export function target(save: Save): { x: number; z: number; name: string; id: string; desk?: readonly [number, number] } | null {
  const id = save.followed, spot = spotOf(id), own = spot ? null : save.marks.find((one) => one.id === id);
  return spot ? { x: spot.x, z: spot.z, name: spot.name, id: spot.id, desk: spot.desk } : own ? { x: own.x, z: own.z, name: '', id: own.id } : null;
}

/** Which stretches of the blue main a place gives back. From the furniture of the plan, each to the closest place on its road. */
const PIPES: [string, [road: string, from: number, to: number][]][] = (() => {
  const near: Record<string, string[]> = { 'grande-route': ['pneu-creve', 'trois-gouttes', 'corolle'], 'route-du-barrage': ['barrage', 'arrose-toi', 'bistrot'] }, out = new Map<string, [string, number, number][]>();
  for (const { kind, road, from, to } of FURNITURE) {
    if (kind !== 'pipe' || !near[road]) continue;
    const a = shareAt(road, from[0], from[1]).t, b = shareAt(road, to[0], to[1]).t, mid = (a + b) / 2;
    let best = '', gap = Infinity;
    for (const id of near[road]) { const spot = spotOf(id); if (!spot) continue; const g = Math.min(Math.abs(shareAt(road, spot.x, spot.z).t - mid), Math.abs(shareAt(road, spot.x, spot.z).t - b)); if (g < gap) [best, gap] = [id, g]; }
    if (best) out.set(best, [...(out.get(best) ?? []), [road, a, b]]);
  }
  return [...out];
})();
