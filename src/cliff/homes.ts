import { adobe, stone, tinted, vigas } from '../architecture/clay/masonry';
import { archway, box } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { boards, door, foliage, heap, jug, lantern, pot, sash, shutters, towel } from '../quarter/fittings';
import { copper, DARK, decking, railing, shade as canopy, strut, timber, TONE, tresses, WOOD } from './kit';

/** An opening of a wall: m along it, m over the floor, sizes. `kind`: a door, a small window, one with shutters. Along the front, or along the side that looks to +x. */
export interface Eye { x: number; y: number; w?: number; h?: number; kind?: 'door' | 'slit' | 'shut' | 'big' | 'hatch'; /** On the side that looks to +x; −1: to −x. */ side?: boolean | -1; /** On the back wall. */ back?: boolean; lit?: number; color?: number }
export interface Home {
  w: number; h: number; d: number; color?: number; eyes: readonly Eye[];
  /** What is on it. */
  top?: 'garden' | 'pergola' | 'line' | 'gable' | 'lean' | 'bare';
  /** m along the front, width: an awning. */
  shade?: [x: number, w: number, y: number]; beams?: number; scars?: number; balcony?: [x: number, y: number, w: number]; cell?: number;
}
const BARE: Look = { color: 0xc07a5c, kind: 'stone', wear: 0.12 };
/** A house of lime on a ledge, its front at z = 0 toward +z. None is twice the same: what makes them is given one by one. */
export function home(b: Builder, { w, h, d, color = TONE.lime, eyes, top = 'bare', shade, beams = 0, scars = 1, balcony, cell = 0.1 }: Home): void {
  const flat = top === 'gable' || top === 'lean', size = (e: Eye): [number, number] => [e.w ?? (e.kind === 'door' ? 0.85 : e.kind === 'big' ? 1.1 : e.kind === 'hatch' ? 1.2 : e.kind === 'shut' ? 0.6 : 0.34), e.h ?? (e.kind === 'door' ? 1.9 : e.kind === 'big' ? 1.3 : e.kind === 'hatch' ? 1.05 : e.kind === 'shut' ? 0.95 : 0.6)];
  const place = (e: Eye, out = 0): { at: P3; yaw: number } => (e.side === -1 ? { at: [-w / 2 - out, e.y, -d / 2 + e.x], yaw: -Math.PI / 2 } : e.side ? { at: [w / 2 + out, e.y, -d / 2 - e.x], yaw: Math.PI / 2 } : e.back ? { at: [e.x, e.y, -d - out], yaw: Math.PI } : { at: [e.x, e.y, out], yaw: 0 });
  adobe(b, {
    look: { color: tinted(b, color, 0.035), wear: 0.16 }, bare: BARE, reveal: { color: 0xb98268, wear: 0.2 }, soft: 0.07, chips: 4, cell,
    bodies: [{ w, h, d, at: [0, 0, -d / 2], round: 0.26, batter: 0.16, parapet: flat ? undefined : [0.32, 0.26], worn: 1 }],
    holes: eyes.map((e) => { const [ew, eh] = size(e); return { flat: archway(ew, eh, 0, 0, e.kind === 'shut' ? 0.16 : undefined), ...place(e), deep: e.kind === 'door' ? 0.42 : 0.32, frame: [0.09, 0.04] as [number, number] }; }),
    scars: Array.from({ length: scars }, () => ({ at: [b.between(-0.4, 0.4) * w, b.between(0.2, 0.9) * h, 0] as P3, size: b.between(0.5, 0.95), tall: b.between(0.4, 0.9) })),
    more: [box(w * 0.98, 1.6, d * 0.98, 0.2).at(0, -2, -d / 2)],
  });
  for (const e of eyes) {
    const [ew, eh] = size(e), { at, yaw } = place(e, -0.26);
    b.at(at, yaw, () => {
      if (e.kind === 'door') b.at([0, 0, -0.06], 0, () => door(b, ew - 0.04, eh - 0.02, e.color ?? 0x6b4632));
      else if (e.kind === 'hatch') hatch(b, ew, eh, e.color ?? TONE.green);
      else { b.at([0, 0, -0.03], 0, () => sash(b, ew, eh, { lit: e.lit ?? 0.7, bars: ew > 0.5 ? [2, 2] : [1, 2] })); if (e.kind === 'shut') b.at([0, 0, 0.24], 0, () => shutters(b, ew, eh, e.color ?? TONE.indigo, [b.between(0.05, 0.4), b.between(0.1, 0.7)])); }
    });
  }
  if (beams) b.at([0, h - 0.62, 0], 0, () => vigas(b, w * 0.86, beams, 0.34, 0.075));
  if (shade) b.at([shade[0], shade[2], 0.02], 0, () => canopy(b, shade[1]));
  if (balcony) b.at([balcony[0], balcony[1], 0.55], 0, () => { decking(b, balcony[2], 1.15, { joists: 2 }); railing(b, [[-balcony[2] / 2, 0, -0.5], [-balcony[2] / 2, 0, 0.52], [balcony[2] / 2, 0, 0.52], [balcony[2] / 2, 0, -0.5]], 0.85, 0.3, { solid: false }); for (const x of [-0.36, 0.36]) b.at([0, -0.2, -0.6], 0, () => strut(b, x * balcony[2], 0.9, 0.95, 0.12)); b.at([0.2 * balcony[2], 0.05, 0.58], 0, () => tresses(b, 0.7, 0.8)); });
  if (top === 'garden') { foliage(b, Array.from({ length: Math.round(w * 1.1) }, (_, k) => ({ at: [(-0.42 + (0.84 * (k + 0.5)) / Math.round(w * 1.1)) * w, h + 0.12 + b.between(0, 0.25), -d * b.between(0.12, 0.6)] as P3, r: b.between(0.34, 0.6) })), { low: 0x587a2e, high: 0x9ab53f, leaf: 0.2, thick: 0.9, flower: 0.08, tints: [0xe58a2e, 0xf0cf5a, TONE.tomato] }); b.at([-w * 0.2, h - 0.03, 0.05], 0, () => tresses(b, w * 0.34, 0.9)); }
  if (top === 'pergola') {
    for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) for (const z of [-0.25, -d + 0.35]) timber(b, [x, h - 0.4, z], [x, h + 1.95, z], 0.12, 0.12, { ...WOOD, ghost: true });
    for (const z of [-0.25, -d + 0.35]) timber(b, [-w / 2 - 0.1, h + 1.95, z], [w / 2 + 0.1, h + 1.95, z], 0.11, 0.13, { ...WOOD, ghost: true });
    for (let k = 0; k <= 5; k++) timber(b, [(-0.5 + k / 5) * w, h + 2.05, 0.05], [(-0.5 + k / 5) * w, h + 2.05, -d + 0.05], 0.07, 0.08, { ...WOOD, ghost: true });
    foliage(b, Array.from({ length: Math.round(w * d * 0.55) }, () => ({ at: [b.between(-0.5, 0.5) * w, h + 2.15 + b.between(0, 0.15), -d * b.between(0, 1)] as P3, r: b.between(0.34, 0.5) })), { low: 0x587a2e, high: 0xa3bf45, leaf: 0.2, thick: 0.8, flower: 0.1, tints: [0x7a2f6a, 0xe58a2e] });
    b.at([w * 0.28, h + 1.85, -0.3], 0, () => lantern(b, 0.25, 0.95, 1.1, 7));
  }
  if (top === 'line') { for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) timber(b, [x, h - 0.4, -d * 0.4], [x, h + 1.6, -d * 0.4], 0.09, 0.09, { ...DARK, ghost: true }); b.tube([[-w / 2 + 0.3, h + 1.5, -d * 0.4], [0, h + 1.36, -d * 0.4], [w / 2 - 0.3, h + 1.5, -d * 0.4]], 0.014, 4, { color: 0x9a7448, kind: 'straw', ghost: true }); for (let k = 0; k < Math.round(w); k++) b.at([(-0.36 + (0.72 * k) / Math.max(1, Math.round(w) - 1)) * w, h + 1.39, -d * 0.4], 0, () => towel(b, 0.6, 0.9, b.pick([TONE.linen, TONE.linen, 0xdfe3e6, 0xe7c9b4]), b.pick([TONE.indigo, TONE.linen, TONE.pale]))); }
  if (top === 'gable') gable(b, w, h, d);
  if (top === 'lean') b.at([0, h + 0.75, -d - 0.1], 0, () => copper(b, w + 0.7, d + 0.75, 1.0, { corbels: false, rafters: 4 }));
  if (top === 'bare') { b.at([w * 0.25, h - 0.3, -d * 0.4], 0, () => pot(b, 0.24, 0.42, 0x9a6a48, 'agave')); if (w > 3) b.at([-w * 0.28, h - 0.3, -d * 0.3], 0, () => pot(b, 0.2, 0.34, 0x9a6a48, 'herb')); }
}
/** An opening through which one sells: a dark room behind, a leaf held up by a stick, a shelf with what there is today. */
function hatch(b: Builder, w: number, h: number, color: number): void {
  b.at([0, h / 2, -0.04], 0, () => b.box(w + 0.1, h + 0.05, 0.02, { color: 0x2e1c18, kind: 'plain', ghost: true }));
  b.at([0, h - 0.02, 0.3], 0, () => boards(b, w, 0.62, { color, kind: 'wood', wear: 0.2 }, { bars: true }), -1.05);
  for (const x of [-0.4, 0.4]) timber(b, [x * w, 0.3, 0.3], [x * w, h + 0.24, 0.78], 0.035, 0.035, { ...DARK, ghost: true });
  timber(b, [-w / 2 - 0.12, -0.02, 0.42], [w / 2 + 0.12, -0.02, 0.42], 0.44, 0.07, WOOD); for (const x of [-0.42, 0.42]) timber(b, [x * w, -0.4, 0.26], [x * w, -0.06, 0.56], 0.06, 0.07, { ...DARK, ghost: true });
  b.at([-w * 0.24, 0.02, 0.42], 0, () => heap(b, w * 0.4, 0.3, 0.07, [0xd8432b, 0xe58a2e])); b.at([w * 0.2, 0.02, 0.44], 0, () => jug(b, 0.26)); b.at([w * 0.4, 0.02, 0.4], 0, () => jug(b, 0.2, 0xb86a4a));
}
/** Two slopes of copper, the ridge along x; the ends are filled with boards. */
export function gable(b: Builder, w: number, h: number, d: number, rise = 0.95): void {
  for (const s of [0, 1]) b.at([0, h + rise, -d / 2], s * Math.PI, () => copper(b, w + 0.7, d / 2 + 0.45, rise * 1.28, { corbels: false, rafters: 4, sag: 0.03 }));
  for (const x of [-w / 2 + 0.03, w / 2 - 0.13]) b.at([x, h - 0.04, -d / 2], Math.PI / 2, () => b.slab([[-d / 2 + 0.05, 0], [d / 2 - 0.05, 0], [0, rise - 0.08]], 0.1, { ...WOOD, color: 0x7d5233 }));
  timber(b, [-w / 2 - 0.4, h + rise + 0.03, -d / 2], [w / 2 + 0.4, h + rise + 0.03, -d / 2], 0.13, 0.1, { ...WOOD, ghost: true });
}
/** A low wall of lime along points, broken here and there, a pot on it. */
export function lowWall(b: Builder, line: P3[], { h = 0.72, thick = 0.34, color = 0xe6c2a2, gaps = 0.1, deep = 0.25 }: { h?: number; thick?: number; color?: number; gaps?: number; /** m, how far its foot goes under the ground. */ deep?: number } = {}): void {
  for (let k = 0; k + 1 < line.length; k++) {
    const [ax, ay, az] = line[k], [cx, cy, cz] = line[k + 1], long = Math.hypot(cx - ax, cz - az), yaw = Math.atan2(-(cz - az), cx - ax);
    for (let s = 0; s < long;) { const own = Math.min(long - s, b.between(0.9, 1.6)), t = (s + own / 2) / long, down = b.random() < gaps ? 0.45 : 1; b.at([ax + (cx - ax) * t, ay + (cy - ay) * t - deep, az + (cz - az) * t], yaw + b.between(-0.02, 0.02), () => stone(b, own + 0.02, (h * b.between(0.93, 1.07)) * down + deep, thick, { color: tinted(b, color, 0.05), kind: 'plaster', wear: 0.2 }, { bites: 5, deep: 0.08, cell: 0.1 })); s += own; }
  }
}
