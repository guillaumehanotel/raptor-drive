import { ROADS } from '../canton/plan';
import { foldOf, SHEET } from './data';
import { smooth } from './letters';
import { BANNER, FRAME, LARGE } from './print';

/** Where Pete writes so that nothing covers what must be read. All boxes are in points of the screen, from the north-west corner of the whole sheet. No page here: tools/check-atlas.mjs runs it. */
export const UNIT = 10; // m
export const ux = (x: number): number => (x - SHEET.x0) / UNIT;
export const uy = (z: number): number => (z - SHEET.z0) / UNIT;
export const PANEL = { w: (SHEET.x1 - SHEET.x0) / SHEET.cols / UNIT, h: (SHEET.z1 - SHEET.z0) / SHEET.rows / UNIT } as const;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface Open { west: number; south: number }
/** Is this part of the sheet unfolded? */
export const opened = (sheet: Open, x: number, z: number): boolean => { const need = foldOf(x, z); return need.west <= sheet.west && need.south <= sheet.south; };

/** Points per unit, and the scale of the drawings (`p`), of the words (`l`) and of the printed names (`n`) at that distance. */
export interface View { zoom: number; p: number; l: number; n: number }
export const viewOf = (zoom: number): View => ({ zoom, p: clamp(zoom / 0.78, 0.6, 1.3), l: clamp(zoom / 0.9, 0.86, 1.22), n: clamp(zoom / 1.15, 1, 1.5) });
/** The eye is close: views, jumps, small names. */
export const NEAR = 1.02;
/** So far that a label is given only to what matters now. */
export const FAR = 0.5;

/** The roads once and for all: their soft line in units. */
export const WAYS = new Map(ROADS.map(({ id, kind, points }) => [id, { kind, points: smooth(points.map(([x, z]) => [ux(x), uy(z)] as const), 8) }]));
/** Points every 60 m of what is better not written upon. */
const every = (points: readonly (readonly [number, number])[], step = 6): number[] => { const out: number[] = []; let left = 0; for (let k = 1; k < points.length; k++) { const [ax, ay] = points[k - 1], dx = points[k][0] - ax, dy = points[k][1] - ay, l = Math.hypot(dx, dy); let s = left; for (; s < l; s += step) out.push(ax + (dx * s) / l, ay + (dy * s) / l); left = s - l; } return out; };
const ROADSIDE = [...WAYS.values()].filter(({ kind }) => kind !== 'track').flatMap(({ points }) => every(points)), TITLES = LARGE.flatMap((points) => every(smooth(points.map(([x, z]) => [ux(x), uy(z)] as const), 8)));

export type Box = readonly [x0: number, y0: number, x1: number, y1: number, who: string];
export interface Try { x: number; y: number }
export class Desk {
  readonly boxes: Box[] = [];
  private readonly edge: readonly [number, number, number, number];
  private readonly folds: { x: number[]; y: number[] } = { x: [], y: [] };
  constructor(readonly view: View, sheet: Open) {
    const { zoom } = view, w = PANEL.w * zoom, h = PANEL.h * zoom;
    // Inside the frame: the band around it is for the squares.
    this.edge = [Math.max((SHEET.cols - sheet.west) * w + 5, ux(FRAME.x0) * zoom + 2), uy(FRAME.z0) * zoom, ux(FRAME.x1) * zoom - 2, Math.min(sheet.south * h - 5, uy(FRAME.z1) * zoom - 2)];
    for (let c = SHEET.cols - sheet.west + 1; c < SHEET.cols; c++) this.folds.x.push(c * w);
    for (let r = 1; r < sheet.south; r++) this.folds.y.push(r * h);
    // The heading, the town and its name.
    this.put(ux(0) * zoom, uy(0) * zoom, 205 * zoom, 205 * zoom, 'print');
    this.put(SHEET.cols * w * 0.5, (uy(FRAME.z0) - FRAME.band / UNIT) * 0.5 * zoom, SHEET.cols * w, (uy(FRAME.z0) - FRAME.band / UNIT) * zoom, 'print');
    this.put(ux(BANNER.x) * zoom, uy(BANNER.z) * zoom, (BANNER.half / 5) * zoom, (BANNER.tall / UNIT) * zoom, 'print');
  }
  put(cx: number, cy: number, w: number, h: number, who: string): void { this.boxes.push([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, who]); }
  /** Share of the box that is taken or outside of the paper. */
  taken(cx: number, cy: number, w: number, h: number, but = ''): number {
    const x0 = cx - w / 2, y0 = cy - h / 2, x1 = cx + w / 2, y1 = cy + h / 2, [ex0, ey0, ex1, ey1] = this.edge;
    let area = 0;
    for (const [a, b, c, d, who] of this.boxes) if (who !== but && a < x1 && c > x0 && b < y1 && d > y0) area += (Math.min(c, x1) - Math.max(a, x0)) * (Math.min(d, y1) - Math.max(b, y0));
    if (x0 < ex0) area += (ex0 - x0) * h * 3; if (x1 > ex1) area += (x1 - ex1) * h * 3; if (y0 < ey0) area += (ey0 - y0) * w * 3; if (y1 > ey1) area += (y1 - ey1) * w * 3;
    return area / (w * h);
  }
  /** What is a pity: a road, a large name, a fold under the words. */
  pity(cx: number, cy: number, w: number, h: number): number {
    const { zoom } = this.view, x0 = (cx - w / 2) / zoom, y0 = (cy - h / 2) / zoom, x1 = (cx + w / 2) / zoom, y1 = (cy + h / 2) / zoom;
    let sum = 0;
    for (let k = 0; k < ROADSIDE.length; k += 2) if (ROADSIDE[k] > x0 && ROADSIDE[k] < x1 && ROADSIDE[k + 1] > y0 && ROADSIDE[k + 1] < y1) sum += 0.35;
    for (let k = 0; k < TITLES.length; k += 2) if (TITLES[k] > x0 - 9 && TITLES[k] < x1 + 9 && TITLES[k + 1] > y0 - 9 && TITLES[k + 1] < y1 + 9) sum += 1.1;
    for (const x of this.folds.x) if (x > cx - w / 2 - 7 && x < cx + w / 2 + 7) sum += 2.6;
    for (const y of this.folds.y) if (y > cy - h / 2 - 6 && y < cy + h / 2 + 6) sum += 2.6;
    return sum;
  }
  /** The best of some places, the first ones preferred. Null when all are taken by more than `most`. */
  find(x: number, y: number, w: number, h: number, tries: readonly Try[], most: number, who: string, folds = 1): Try | null {
    let best: Try | null = null, least = Infinity, taken = 0;
    for (const [k, one] of tries.entries()) { const hard = this.taken(x + one.x, y + one.y, w, h, who), cost = hard * 140 + this.pity(x + one.x, y + one.y, w, h) * folds + k * 0.45; if (cost < least) [best, least, taken] = [one, cost, hard]; }
    if (!best || taken > most) return null;
    this.put(x + best.x, y + best.y, w, h, who);
    return best;
  }
}
/** Around a box of half-size (a, b), for one of half-size (w, h). First the side asked for. */
export function around(a: number, b: number, w: number, h: number, first: 'n' | 'e' | 's' | 'w', gap = 3): Try[] {
  const n = -(b + h + gap), s = b + h + gap, e = a + w + gap, o = -(a + w + gap), sides: Record<string, Try[]> = {
    n: [{ x: 0, y: n }, { x: w * 0.5, y: n }, { x: -w * 0.5, y: n }], s: [{ x: 0, y: s }, { x: w * 0.5, y: s }, { x: -w * 0.5, y: s }],
    e: [{ x: e, y: 0 }, { x: e, y: -b * 0.7 }, { x: e, y: b * 0.7 }], w: [{ x: o, y: 0 }, { x: o, y: -b * 0.7 }, { x: o, y: b * 0.7 }] };
  const order = { n: 'nsew', s: 'snew', e: 'ewns', w: 'wens' }[first];
  return [...order].flatMap((side) => sides[side]);
}
