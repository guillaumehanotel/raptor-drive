import { FURNITURE, ROADS } from '../canton/plan';
import { JOBS, REGIONS, SHEET, SPOTS, spotOf, type RegionId, type Spot } from './data';
import { arrow, CIRCLE, drawingOf, JUMP, POST, QUESTION, RING, SIGNS, STAMP, VIEW, type Crayon } from './drawings';
import { around, Desk, FAR, NEAR, opened, PANEL, UNIT, ux, uy, viewOf, WAYS, type Open, type Try } from './layout';
import { dice, line, seedOf, sketch, widthOf, write } from './letters';
import { FRAME, NAMES, ROAD_NAMES } from './print';
import type { Save } from './save';

/** What Pete adds to the printed sheet, and the printed names, as one drawing made again at each opening and each time the eye comes closer. One unit is 10 m; what is in `.mark`, `.word` and `.name` is in points of the screen, each with its scale (layout.ts). */
export { opened, PANEL, UNIT, uy, WAYS } from './layout';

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
const LETTER = 9.6, TYPED = { size: LETTER, slab: 0.9, track: 0.2 };
interface Paper { w: number; h: number; at(x: number, y: number): string }
/** A label of the depot: gummed paper, a red rule, the name typed. */
function label(name: string, seed: number): Paper {
  const rows = wrap(name), w = Math.max(...rows.map((one) => widthOf(one, TYPED))) + 19, h = rows.length * 15 + 8;
  return { w, h, at(cx, cy) {
    const next = dice(seed), x = cx - w / 2, y = cy - h / 2, cut = () => f((next() - 0.5) * 1.6), turn = f((next() - 0.5) * 4), box = `M${f(x)} ${f(y)}l${f(w)} ${cut()}l${cut()} ${f(h)}l${f(-w)} ${cut()}Z`;
    return `<g class="label" transform="rotate(${turn} ${f(cx)} ${f(cy)})"><path d="${box}" transform="translate(1.4 2.4)" fill="#3a2416" opacity="0.4"/><path d="${box}" fill="#fbf4e1"/><path d="M${f(x + 3)} ${f(y + 3)}h${f(w - 6)}v${f(h - 6)}h${f(6 - w)}Z" fill="none" stroke="#b83a27" stroke-width="1.1"/><path d="${rows.map((one, k) => write(one, { ...TYPED, x: cx, y: y + 14.8 + k * 15, anchor: 'middle' })).join('')}" fill="none" stroke="#33261f" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="round" pathLength="1"/></g>`;
  } };
}
interface Said { text: string; ink?: Crayon | 'lead'; struck?: boolean }
/** Pencil, over a place where the print was rubbed out a little. */
function aside(said: readonly Said[], seed: number, size = 11, most = 15): Paper {
  const rows = said.flatMap(({ text, ink = 'lead', struck }) => wrap(text, most).map((one) => ({ one, ink, struck }))), w = Math.max(...rows.map(({ one }) => widthOf(one, { size }))) + 8, h = rows.length * 15 + 3;
  return { w, h, at(cx, cy) {
    const turn = f((dice(seed + 5)() - 0.5) * 6), top = cy - h / 2;
    let out = `<g class="aside" transform="rotate(${turn} ${f(cx)} ${f(cy)})"><rect class="rubbed" x="${f(cx - w / 2)}" y="${f(top)}" width="${f(w)}" height="${h}" rx="7"/>`;
    for (const [k, { one, ink, struck }] of rows.entries()) { const y = top + 13.6 + k * 15, wide = widthOf(one, { size }); out += `<path class="lead" pathLength="1" style="stroke:url(#ink-${ink})" d="${write(one, { size, x: cx, y, anchor: 'middle', shake: 0.8, seed: seed + k })}"/>`; if (struck) out += `<path class="lead" pathLength="1" d="${sketch(`M${f(cx - wide / 2 - 3)} ${f(y - 4)}L${f(cx + wide / 2 + 3)} ${f(y - 6)}`, seed + k, 0.5, true)}"/>`; }
    return `${out}</g>`;
  } };
}

type Way = readonly (readonly [number, number])[];
const sums = new WeakMap<Way, number[]>();
const lengths = (way: Way): number[] => { let own = sums.get(way); if (!own) { let long = 0; sums.set(way, own = way.map((p, k) => (long += k ? Math.hypot(p[0] - way[k - 1][0], p[1] - way[k - 1][1]) : 0))); } return own; };
const along = (way: Way, k: number): number => lengths(way)[k];
/** Part of a way, `from` and `to` 0..1 of its length, moved to its right by `beside` units. */
function part(way: Way, from: number, to: number, beside = 0): (readonly [number, number])[] {
  const own = lengths(way), long = own[own.length - 1], some = way.filter((_, k) => own[k] >= from * long && own[k] <= to * long);
  return beside ? some.map(([x, y], k) => { const a = some[Math.max(0, k - 2)], b = some[Math.min(some.length - 1, k + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * beside, y + ((b[0] - a[0]) / l) * beside] as const; }) : some;
}
const stretch = (way: Way, from: number, to: number, beside = 0): string => line(part(way, from, to, beside));
/** Share of a way at the place closest to one. */
export function shareAt(id: string, x: number, z: number): { t: number; gap: number } {
  const way = WAYS.get(id)!.points, px = ux(x), py = uy(z); let long = 0, at = 0, gap = Infinity;
  for (let k = 1; k < way.length; k++) { const [ax, ay] = way[k - 1], dx = way[k][0] - ax, dy = way[k][1] - ay, l = Math.hypot(dx, dy) || 1e-6, t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (l * l))), d = Math.hypot(ax + dx * t - px, ay + dy * t - py); if (d < gap) { gap = d; at = long + l * t; } long += l; }
  return { t: at / long, gap: gap * UNIT };
}
export const TRACKS: readonly string[] = [...WAYS].filter(([, { kind }]) => kind === 'track').map(([id]) => id);

/** The places of a region, and how many are known. The help comes late: three quarters found, not all. */
export function tally(save: Save, region: RegionId): { all: Spot[]; found: number; missing: Spot[]; help: boolean } {
  const all = SPOTS.filter((one) => one.region === region), missing = all.filter(({ id }) => save.level(id) < 2), found = all.length - missing.length;
  return { all, found, missing, help: missing.length > 0 && found >= all.length * 0.8 };
}
export interface Pose { x: number; z: number; heading: number }
export interface Drawn { svg: string; /** Where each place, track and mark is on the screen, in units: what one points at. */ at: Map<string, readonly [x: number, y: number]>; desk: Desk }
/** Half of a drawing of a place, in points at the usual size. */
const DRAWN = { w: 30, h: 23 }, ROUND = { w: 17, h: 17 }, ASK = { w: 12, h: 16 };
const ASKED: readonly Try[] = [{ x: 0, y: -4 }, { x: 21, y: -10 }, { x: -21, y: -10 }, { x: 21, y: 12 }, { x: -21, y: 12 }, { x: 0, y: -28 }, { x: 0, y: 28 }];

/**
 * The whole of it, for one distance of the eye. `fresh`: what changed since the map was last open is drawn before the eyes of the player.
 * What cannot move is laid first (drawings, hat, crayons), then labels, letters, stamps, words of Pete, and last the small printed names: whoever finds no room waits for a closer look.
 */
export function draw(save: Save, sheet: Open, pose: Pose | null, fresh: ReadonlySet<string>, zoom = 1): Drawn {
  const view = viewOf(zoom), { p, l, n } = view, desk = new Desk(view, sheet), at = new Map<string, readonly [number, number]>(), near = zoom >= NEAR, far = zoom < FAR, aim = target(save);
  let under = '', body = '', words = '', top = '';
  const group = (x: number, y: number, kind: 'mark' | 'word' | 'name', inner: string, news = false) => `<g transform="translate(${f(x)} ${f(y)})"><g class="${kind}${news ? ' fresh' : ''}">${inner}</g></g>`;
  /** For words, from the middle of a place: tries in points of the screen. */
  const set = (paper: Paper, x: number, y: number, tries: readonly Try[], most: number, who: string, folds = 1): string | null => { const found = desk.find(x * zoom, y * zoom, paper.w * l, paper.h * l, tries, most, `note.${who}`, folds); return found && paper.at(found.x / l, found.y / l); };

  // ---- Under everything: the water that was brought back, in blue crayon along the road, and the tracks, which were never printed.
  for (const [id, pieces] of PIPES) if (save.level(id) >= 5) for (const [road, from, to] of pieces) under += `<path class="main${fresh.has(id) ? ' fresh" pathLength="1' : ''}" d="${stretch(WAYS.get(road)!.points, Math.min(from, to), Math.max(from, to), 5.4 / Math.min(1, zoom))}"/>`;
  const heard: string[] = [];
  for (const id of TRACKS) {
    const own = save.trail(id), way = WAYS.get(id)!.points;
    if (own) under += `<path class="trail" d="${stretch(way, own[0], own[1])}"/>`;
    // Only heard of: where it leaves the road, and no further.
    else if (save.level(id) && opened(sheet, SHEET.x0 + way[0][0] * UNIT, SHEET.z0 + way[0][1] * UNIT)) {
      heard.push(id);
    }
  }
  // The help: where to look, not what for.
  for (const { id } of REGIONS) {
    const { missing, help } = tally(save, id);
    if (help) for (const spot of missing) if (!save.level(spot.id) && opened(sheet, spot.x, spot.z)) { const next = dice(seedOf(spot.id)), x = ux(spot.x + (next() - 0.5) * 700), y = uy(spot.z + (next() - 0.5) * 700); under += `<g transform="translate(${f(x)} ${f(y)})"><path d="${sketch('M4 -56C-40 -60 -62 -28 -58 8C-52 48 -8 62 24 50C60 36 66 -8 48 -36C34 -58 0 -64 -24 -54C-52 -42 -66 -4 -50 26', seedOf(spot.id), 1.6)}" fill="none" stroke="url(#ink-lead)" stroke-linecap="round" style="stroke-width:calc(1.8px * var(--p))"/></g>`; body += group(x, y, 'mark', ASKING); desk.put(x * zoom, y * zoom, 24 * p, 32 * p, 'help'); }
  }

  // ---- What does not move
  const hatAt = pose && opened(sheet, pose.x, pose.z) ? [ux(pose.x), uy(pose.z)] as const : null;
  if (hatAt) desk.put(hatAt[0] * zoom, hatAt[1] * zoom, 38 * p, 38 * p, 'hat');
  for (const one of save.marks) if (opened(sheet, one.x, one.z)) { const x = ux(one.x), y = uy(one.z); at.set(one.id, [x, y]); desk.put(x * zoom, y * zoom, 28 * p, 28 * p, one.id); top += group(x, y, 'mark', `<path d="${SIGNS[one.sign]}" fill="none" stroke="#f3e6c6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.7"/><path d="${SIGNS[one.sign]}" fill="none" stroke="url(#ink-green)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`); }

  interface Laid { spot: Spot; level: number; x: number; y: number; half: { w: number; h: number }; news: boolean }
  const laid: Laid[] = [];
  for (const spot of SPOTS) {
    const level = save.level(spot.id), desked = spot.desk && opened(sheet, spot.desk[0], spot.desk[1]), [mx, mz] = desked ? spot.desk! : [spot.x, spot.z], news = fresh.has(spot.id), follows = aim?.id === spot.id;
    if (!level || !opened(sheet, mx, mz)) continue;
    const small = spot.kind === 'view' || spot.kind === 'jump';
    if (small && !near && !follows) continue;
    if (spot.kind === 'sight' && level > 1 && zoom < 0.62 && !follows && !JOBS.some((job) => job.at === spot.id && open(save, job.id))) continue;
    let x = ux(mx), y = uy(mz);
    if (level === 1) {
      // Beside the road, on a place rubbed clean: a question mark over a red line is not seen.
      const found = desk.find(x * zoom, y * zoom, 26 * p, 34 * p, ASKED.map((one) => ({ x: one.x * p, y: one.y * p })), 9, spot.id, 3)!;
      x += found.x / zoom; y += found.y / zoom;
      body += group(x, y, 'mark', ASKING, news);
      at.set(spot.id, [x, y]); laid.push({ spot, level, x, y, half: { w: ASK.w * p, h: ASK.h * p }, news });
      continue;
    }
    if (spot.kind !== 'place') {
      if (small) body += group(x, y, 'mark', `<path class="lead" pathLength="1" style="stroke-width:2" d="${spot.kind === 'view' ? VIEW : JUMP}"/>`, news);
      desk.put(x * zoom, y * zoom, (small ? 28 : 8) * p, (small ? 24 : 8) * p, spot.id);
      at.set(spot.id, [x, y]); laid.push({ spot, level, x, y, half: small ? { w: 14 * p, h: 12 * p } : { w: 5 * p, h: 5 * p }, news });
      continue;
    }
    const drawing = level >= 3 ? drawingOf(spot.id) : null, half = drawing ? { w: DRAWN.w * p, h: DRAWN.h * p } : { w: ROUND.w * p, h: ROUND.h * p };
    // Pete is there: the drawing makes room for the hat.
    if (hatAt) { const dx = (x - hatAt[0]) * zoom, dy = (y - hatAt[1]) * zoom, gx = half.w + 17 * p, gy = half.h + 17 * p; if (Math.abs(dx) < gx && Math.abs(dy) < gy) { if (gx - Math.abs(dx) < gy - Math.abs(dy)) x = hatAt[0] + ((dx < 0 ? -1 : 1) * gx) / zoom; else y = hatAt[1] + ((dy > 0 ? 1 : -1) * gy) / zoom; } }
    let inner = '';
    if (drawing) {
      inner = '<ellipse class="rubbed" rx="33" ry="25" cy="-3" style="opacity:.8"/>';
      if (level >= 5) for (const [crayon, path] of drawing.paint) inner += `<path d="${path}" fill="url(#ink-${crayon})"/>`;
      inner += `<path class="lead" pathLength="1" d="${drawing.lines}"/>`;
    } else inner = `<path class="lead" pathLength="1" style="stroke-width:2.1" d="${CIRCLE}"/>`;
    body += group(x, y, 'mark', inner, news);
    desk.put(x * zoom, y * zoom, half.w * 2, half.h * 2, spot.id);
    at.set(spot.id, [x, y]); laid.push({ spot, level, x, y, half, news });
  }
  // A track somebody spoke of: a question a little further than the drawing it leaves from.
  for (const id of heard) {
    const way = WAYS.get(id)!.points, long = along(way, way.length - 1);
    let share = 0, end = way[1];
    for (const far of [56, 76, 96, 120]) { share = Math.min(0.6, far / zoom / long); end = way[Math.max(1, way.findIndex((_, k) => along(way, k) >= share * long))]; if (desk.taken(end[0] * zoom, end[1] * zoom, 24 * p, 32 * p) < 0.02) break; }
    under += `<path class="trail heard${fresh.has(id) ? ' fresh' : ''}" d="${stretch(way, 0, share)}"/>`;
    at.set(id, end); desk.put(end[0] * zoom, end[1] * zoom, 22 * p, 30 * p, id); body += group(end[0], end[1], 'mark', ASKING, fresh.has(id));
  }
  laid.sort((a, b) => Number(b.spot.id === aim?.id) - Number(a.spot.id === aim?.id) || b.level - a.level || a.y - b.y);

  // ---- The red crayon goes twice around where one is going. Nothing else is red on this map.
  const ringed = aim && laid.find(({ spot }) => spot.id === aim.id), own = aim && !ringed ? at.get(aim.id) : null, ringAt = ringed ? [ringed.x, ringed.y] : own;
  let ring = { w: 0, h: 0 };
  if (ringAt) { const k = ringed && ringed.half.w > 20 * p ? 1.42 : 0.95; ring = { w: 31 * k * p, h: 29 * k * 0.9 * p }; desk.put(ringAt[0] * zoom, ringAt[1] * zoom, ring.w * 1.8, ring.h * 1.8, 'ring'); top += group(ringAt[0], ringAt[1], 'mark', `<path class="ring" d="${RING}" transform="scale(${k} ${f(k * 0.9)})" fill="none" stroke="url(#ink-red)" stroke-width="${f(5.4 / k)}" stroke-linecap="round"/>`); }

  // ---- The labels
  const labels = new Map<string, { x: number; y: number; w: number; h: number }>();
  for (const { spot, level, x, y, half, news } of laid) {
    if (spot.kind !== 'place' || level < 2 || (spot.desk && at.get(spot.id) && opened(sheet, spot.desk[0], spot.desk[1]))) continue;
    const mine = spot.id === aim?.id, big = mine ? ring : half, paper = label(spot.name, seedOf(spot.id)), found = desk.find(x * zoom, y * zoom, paper.w * l, paper.h * l, around(Math.max(half.w, big.w), Math.max(half.h, big.h), (paper.w * l) / 2, (paper.h * l) / 2, spot.tag), far ? (mine ? 1 : 0.02) : 0.12, `label.${spot.id}`, 0.5);
    if (!found) continue;
    labels.set(spot.id, { ...found, w: paper.w * l, h: paper.h * l });
    words += group(x, y, 'word', paper.at(found.x / l, found.y / l), news);
  }

  // ---- A letter where somebody waits, as in the notebook: sealed for a mission, a card for what is done besides.
  const waiting = new Map<string, number>();
  for (const job of JOBS) {
    const state = save.job(job.id), one = laid.find(({ spot }) => spot.id === job.at);
    if (!state || state === 'done' || !one) continue;
    const count = waiting.get(job.at) ?? 0, big = { w: Math.max(one.half.w, one.spot.id === aim?.id ? ring.w : 0), h: Math.max(one.half.h, one.spot.id === aim?.id ? ring.h : 0) }, a = big.w + 11 * p, b = big.h * 0.6;
    waiting.set(job.at, count + 1);
    const found = desk.find(one.x * zoom, one.y * zoom, 25 * p, 19 * p, [{ x: a, y: -b }, { x: -a, y: -b }, { x: a, y: b }, { x: -a, y: b }, { x: 0, y: -big.h - 11 * p }, { x: 0, y: big.h + 11 * p }], 9, `job.${job.id}`, 0.4)!;
    top += group(one.x, one.y, 'mark', `<g transform="translate(${f(found.x / p)} ${f(found.y / p)}) rotate(${job.side ? 7 : -8})">${post(job.side, state === 'taken')}</g>`, fresh.has(job.id));
  }

  // ---- The postmark, on a corner of the label
  for (const { spot, level, x, y, half, news } of laid) {
    if (spot.kind !== 'place' || level < 4) continue;
    const tag = labels.get(spot.id), r = 13 * l, corners: Try[] = tag ? [[1, -1], [-1, -1], [1, 1], [-1, 1]].flatMap(([sx, sy]) => [{ x: tag.x + sx * (tag.w / 2 + 3 * l), y: tag.y + sy * (tag.h / 2 + 3 * l) }, { x: tag.x + sx * (tag.w / 2 + 11 * l), y: tag.y + sy * 3 * l }]) : [[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => ({ x: sx * (half.w + r + 2), y: sy * half.h * 0.4 }));
    const found = desk.find(x * zoom, y * zoom, r * 2, r * 2, corners, 0.6, `label.${spot.id}`, 0.6);
    if (!found) continue;
    const flip = tag ? Math.sign(found.x - tag.x) || 1 : Math.sign(found.x), free = desk.taken(x * zoom + found.x + flip * 25 * l, y * zoom + found.y, 20 * l, 16 * l, `label.${spot.id}`) < 0.02, turn = f((dice(seedOf(spot.id) + 3)() - 0.6) * 26);
    if (free) desk.put(x * zoom + found.x + flip * 25 * l, y * zoom + found.y, 20 * l, 16 * l, 'stamp');
    words += group(x, y, 'word', `<g class="stamp" transform="translate(${f(found.x / l)} ${f(found.y / l)}) rotate(${turn}) scale(0.76)"><path d="${STAMP.rings}" fill="none" stroke="url(#ink-stamp)" stroke-width="2.5"/>${free ? `<path d="${STAMP.waves}" transform="scale(${flip} 1)" fill="none" stroke="url(#ink-stamp)" stroke-width="2"/>` : ''}<path d="${write('42', { size: 10.5, y: 5.2, anchor: 'middle', slab: 1.1 })}" fill="none" stroke="url(#ink-stamp)" stroke-width="2.5"/></g>`, news);
  }

  // ---- The words of Pete: what finds no room is read from closer
  if (!far) for (const { spot, level, x, y, half, news } of laid) {
    if (!spot.note || level < 2 || (spot.kind === 'jump' && level < 3 && save.best(spot.id.replace('jump.', '')) === null)) continue;
    const after = level >= 5 ? spot.after : undefined, seed = seedOf(spot.id), said: Said[] = after ? (zoom >= 0.9 ? [{ text: spot.note, struck: true }, { text: after, ink: 'blue' }] : [{ text: after, ink: 'blue' }]) : [{ text: spot.note }], follows = spot.id === aim?.id, a = Math.max(half.w, follows ? ring.w : 0), b = Math.max(half.h, follows ? ring.h : 0);
    if (spot.kind === 'sight') {
      // From further, with an arrow.
      const paper = aside(said, seed), [ax, ay] = spot.aside, w = (paper.w * l) / 2, h = (paper.h * l) / 2, tries: Try[] = [{ x: ax * l, y: ay * l }, { x: -ax * l, y: ay * l }, { x: ax * l, y: -ay * l }, { x: 0, y: 40 * l }, { x: 0, y: -40 * l }, { x: w + 26 * l, y: -8 }, { x: -w - 26 * l, y: 8 }, { x: w + 14 * l, y: 34 * l }, { x: -w - 14 * l, y: 34 * l }], found = desk.find(x * zoom, y * zoom, w * 2, h * 2, tries, 0.02, `note.${spot.id}`, 1.4);
      if (!found) continue;
      // From the edge of the words which looks at the place.
      const dx = -found.x, dy = -found.y, t = Math.min(w / Math.max(1e-3, Math.abs(dx)), h / Math.max(1e-3, Math.abs(dy))), fx = found.x + dx * t * 1.05, fy = found.y + dy * t * 1.05;
      words += group(x, y, 'word', `${Math.hypot(fx, fy) > 9 ? `<path class="lead" pathLength="1" d="${arrow(fx / l, fy / l, 0, 0, seed)}"/>` : ''}${paper.at(found.x / l, found.y / l)}`, news);
      continue;
    }
    let done: string | null = null;
    for (const most of [15, 26]) { if (done) break; const paper = aside(said, seed, 11, most); done = set(paper, x, y, around(a, b, (paper.w * l) / 2, (paper.h * l) / 2, spot.aside[1] > 0 ? 's' : 'n', 5), 0.015, spot.id, 1.4); }
    if (done) words += group(x, y, 'word', done, news);
  }

  // ---- What is printed small, where nothing else was put
  let printed = '';
  for (const { name, x, z, anchor, far: major, ink } of NAMES) {
    if (!opened(sheet, x, z) || (!near && !major) || far) continue;
    const w = widthOf(name, { size: 9 }), px = ux(x), py = uy(z), cx = anchor === 'middle' ? 0 : anchor === 'start' ? w / 2 : -w / 2;
    if (desk.taken(px * zoom + cx * n, py * zoom - 4.5 * n, (w + 8) * n, 19 * n) > 0.01) continue;
    desk.put(px * zoom + cx * n, py * zoom - 4.5 * n, w * n, 13 * n, 'name');
    printed += group(px, py, 'name', halo(write(name, { size: 9, anchor, slant: ink === 'water' ? 0.24 : ink ? 0 : 0.14 }), ink));
  }
  for (const { id, name, at: middle, side, back, far: major } of ROAD_NAMES) {
    if ((!major && !near) || far) continue;
    const { points } = WAYS.get(id)!, size = (8.6 * n) / zoom, long = along(points, points.length - 1), wide = widthOf(name, { size, track: 1.6 }), half = Math.min(0.24, (wide * 0.62) / long), way = part(points, middle - half, middle + half, side * (back ? -1 : 1) * (4.2 + 4 / zoom));
    if (way.length < 3) continue;
    if (back) way.reverse();
    if (way.some(([x, y], k) => k % 2 === 0 && (!opened(sheet, SHEET.x0 + x * UNIT, SHEET.z0 + y * UNIT) || desk.taken(x * zoom, y * zoom, 11 * n, 11 * n) > 0.1))) continue;
    printed += `<g class="road">${halo(write(name, { size, along: way, track: 1.6 }))}</g>`;
  }
  // The squares, in the band of the frame.
  const band = FRAME.band / UNIT / 2, letter = Math.min(9, FRAME.band / UNIT * zoom * 0.72), mark = (text: string, x: number, z: number, dx: number, dy: number) => { if (opened(sheet, x, z)) printed += group(ux(x) + dx, uy(z) + dy, 'name', `<path class="square" d="${write(text, { size: letter / n, y: letter / n / 2, anchor: 'middle', slab: 0.8 })}"/>`); };
  for (let k = 0; k < 6; k++) { const c = 'ABCDEF'[k], x = FRAME.x0 + 2000 * k + 1000, z = FRAME.z0 + 2000 * k + 1000; mark(c, x, FRAME.z0, 0, -band); mark(c, x, FRAME.z1, 0, band); mark(String(k + 1), FRAME.x0, z, -band, 0); mark(String(k + 1), FRAME.x1, z, band, 0); }
  if (sheet.south === SHEET.rows) for (const [text, x] of [['0', 5130], ['1', 6130], ['2 km', 7130]] as const) printed += group(ux(x), uy(4270) - 9 * n / zoom, 'name', halo(write(text, { size: 8, anchor: text.length > 1 ? 'end' : 'middle' })));

  if (hatAt) top += group(hatAt[0], hatAt[1], 'mark', hat(pose!.heading));
  return { svg: `${under}${printed}${body}${words}${top}`, at, desk };
}
const halo = (d: string, ink?: 'water' | 'red'): string => `<path class="halo" d="${d}"/><path class="type${ink ? ` ${ink}` : ''}" d="${d}"/>`;
const open = (save: Save, job: string): boolean => { const state = save.job(job); return !!state && state !== 'done'; };
/** The letter of a mission, the card of what is done besides. The same in the notebook. */
export const post = (side = false, taken = false): string => `<path d="${side ? POST.card : POST.letter}" transform="translate(1.2 2.2)" fill="#3a2416" opacity="0.4"/><path d="${side ? POST.card : POST.letter}" fill="${side ? '#fbf4e1' : '#eebf57'}" stroke="#33261f" stroke-width="1.6" stroke-linejoin="round"/>${side ? `<path d="${POST.lines}" fill="none" stroke="#33261f" stroke-width="1.3"/><path d="${POST.stamp}" fill="#5b8a5a"/>` : ''}${taken ? '<circle cy="1.500" r="3.400" fill="#33261f"/>' : ''}`;
const ASKING = `<ellipse class="rubbed" rx="13" ry="17" cy="-3" style="opacity:.86"/><path class="lead" pathLength="1" style="stroke-width:2.6" transform="translate(-1 0)" d="${QUESTION}"/>`;
/** The square that is spoken of: its column, its row, and itself. */
export function lit(square: string): string {
  const c = 'ABCDEF'.indexOf(square[0]), r = Number(square[1]) - 1;
  if (c < 0 || !(r >= 0)) return '';
  const x = ux(FRAME.x0 + c * 2000), y = uy(FRAME.z0 + r * 2000), b = FRAME.band / UNIT, w = (FRAME.x1 - FRAME.x0) / UNIT, h = (FRAME.z1 - FRAME.z0) / UNIT;
  return `<path d="M${x} ${uy(FRAME.z0) - b}h200v${h + b * 2}h-200ZM${ux(FRAME.x0) - b} ${y}h${w + b * 2}v200h${-(w + b * 2)}Z" fill="#eebf57" opacity="0.3"/><path d="M${x} ${y}h200v200h-200Z" fill="none" stroke="#c98a1f" style="stroke-width:calc(2.4px * var(--p))"/>`;
}
/** His hat, from above, and the spine stuck in its brim: it points where he looks. */
function hat(heading: number): string {
  const turn = f((-heading * 180) / Math.PI);
  return `<g><ellipse cx="3" cy="5" rx="17" ry="15" fill="#2b1810" opacity="0.42"/><g transform="rotate(${turn})"><path d="M-3.400 13L0 33L3.400 13Z" fill="#7ea04a" stroke="#2b1c14" stroke-width="1.7" stroke-linejoin="round"/></g><path d="M0 -15C10 -16 18 -8 17 1C16 10 8 15 -1 15C-11 15 -18 8 -17 -1C-16 -9 -9 -14 0 -15Z" fill="#7a4a2c" stroke="#2b1c14" stroke-width="1.8"/><path d="M-13 -3C-12 -9 -6 -12 1 -12" fill="none" stroke="#a5703f" stroke-width="2" stroke-linecap="round"/><ellipse rx="9.500" ry="8" fill="#8d5834" stroke="#2b1c14" stroke-width="1.6"/><path d="M-6 0C-2 -3 3 -3 6 0" fill="none" stroke="#4d2c1a" stroke-width="2.2" stroke-linecap="round"/><g transform="translate(9 -7)"><circle r="2.900" cx="2" cy="1" fill="#e0607f"/><circle r="2.900" cx="-2" cy="1" fill="#e0607f"/><circle r="2.900" cy="-2" fill="#e97f98"/><circle r="1.500" fill="#f0c25a"/></g></g>`;
}
/** Somewhere on the map: a place, a mark, or a track somebody spoke of, where it leaves the road. */
export interface Aim { x: number; z: number; name: string; id: string }
export function placeOf(save: Save, id: string | null): Aim | null {
  const spot = spotOf(id), own = spot ? null : save.marks.find((one) => one.id === id), track = spot || own ? null : ROADS.find((one) => one.id === id && one.kind === 'track');
  return spot ? { x: spot.x, z: spot.z, name: spot.name, id: spot.id } : own ? { x: own.x, z: own.z, name: '', id: own.id } : track ? { x: track.points[0][0], z: track.points[0][1], name: track.name, id: track.id } : null;
}
/** What is followed. */
export const target = (save: Save): Aim | null => placeOf(save, save.followed);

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
