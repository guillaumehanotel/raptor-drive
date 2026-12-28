import { tinted, type Adobe, type Body, type Hole } from '../architecture/clay/masonry';
import { archway, rect, round } from '../architecture/clay/sdf';
import type { Builder, P3 } from '../architecture/mesh';
import { boards, climber, door, HUE, pot, sash, shutters, sill, timber } from '../quarter/fittings';
import { walls } from '../quarter/parts-b';
import type { Own } from './design';

interface Spot { at: P3; yaw?: number }
export interface Pane extends Spot { w?: number; h?: number; /** Its top: an arch, a lintel of wood, a bull's eye. */ top?: 'arch' | 'lintel' | 'round'; deep?: number; /** A moulding around it. */ frame?: boolean; leaves?: boolean; sill?: boolean; /** What stands on it, at any richness from there on. */ pot?: number; lit?: number }
export interface Way extends Spot { w?: number; h?: number; top?: 'arch' | 'lintel'; deep?: number; color?: number; ajar?: number; frame?: boolean }

/**
 * A wall and all that goes through it: each opening is said once, and becomes a hole, then what closes it. Somebody lives
 * there: panes, light, pots, a door ajar. Nobody: boards, a shutter which hangs, sand on the threshold.
 */
export class Front {
  private readonly holes: NonNullable<Adobe['holes']> = [];
  private readonly later: (() => void)[] = [];
  constructor(private readonly b: Builder, private readonly own: Own) {}

  /** A hole and nothing in it: a passage, a porch, a counter. */
  hole(hole: Hole & Spot): this { this.holes.push(hole); return this; }
  window({ at, yaw = 0, w = 0.6, h = 0.8, top = 'lintel', deep = 0.28, frame = false, leaves = false, sill: ledge = true, pot: from = 0.55, lit = 0.55 }: Pane): this {
    const { b, own } = this, { dress, alive, design: { wear } } = own, flat = top === 'round' ? round(w / 2, 0, w / 2) : top === 'arch' ? archway(w, h) : rect(w, h, 0, h / 2, 0.05), high = top === 'round' ? w : h;
    this.holes.push({ flat, at, yaw, deep, flare: 0.08, frame: frame ? [0.1, 0.05] : undefined });
    this.later.push(() => b.at(at, yaw, () => {
      b.at([0, 0, -deep + 0.02], 0, () => sash(b, w + 0.04, high + 0.04, { round: top === 'round' ? 1 : 0, frame: dress.door, lit: alive ? lit : 0.0 }));
      if (top === 'lintel') timber(b, [-w / 2 - 0.18, h + 0.07, 0.0], [w / 2 + 0.18, h + 0.06 + b.between(-0.02, 0.02), 0.0], 0.16, 0.15, own.wood);
      if (ledge && top !== 'round') sill(b, w, 0.4, { color: dress.foot, kind: 'terracotta' });
      own.lived(b, () => {
        if (leaves) shutters(b, w, h, dress.door, [b.between(0.05, 0.4), b.between(0.05, 0.4)]);
        if (ledge) own.extra(b, from, () => b.at([b.between(-0.12, 0.12), 0, 0.16], 0, () => pot(b, 0.11, 0.16, tinted(b, dress.roof === 0xb9b0ad ? HUE.tile : dress.roof, 0.1), b.pick(['flower', 'herb', 'flower']))));
      }, () => {
        // Boarded when they left; one leaf still hangs by its lower hinge.
        const boarded = b.random() < 0.6;
        if (boarded) for (let k = 0; k < 2 + Math.round(b.random()); k++) { const y = high * (0.22 + 0.3 * k), lean = b.between(-0.2, 0.2); timber(b, [-w / 2 - 0.12, y - lean * 0.3, 0.05], [w / 2 + 0.12, y + lean * 0.3, 0.06], 0.13, 0.035, { color: HUE.grey, kind: 'wood', wear: 0.3 }); }
        else if (leaves) b.at([w / 2 + 0.05, 0, 0.05], 0, () => b.at([w * 0.22, -0.08, 0], 0.15, () => boards(b, w / 2, h, { color: dress.door, kind: 'wood', wear: 0.35 + wear * 0.2 }, { bars: false, thick: 0.035 }), 0, -0.22));
      });
    }));
    return this;
  }
  door({ at, yaw = 0, w = 0.82, h = 1.9, top = 'arch', deep = 0.34, color, ajar, frame = false }: Way): this {
    const { b, own } = this, { dress, alive } = own;
    this.holes.push({ flat: top === 'arch' ? archway(w, h) : rect(w, h + 0.1, 0, h / 2 - 0.05, 0.03), at: [at[0], at[1] + 0.01, at[2]], yaw, deep, flare: 0.05, frame: frame ? [0.14, 0.06] : undefined });
    this.later.push(() => b.at([at[0], at[1] + 0.02, at[2]], yaw, () => {
      b.at([0, 0, -deep + 0.03], 0, () => door(b, w - 0.04, h - 0.02, color ?? dress.door, { arch: top === 'arch' ? w / 2 : 0, frame: dress.wood, ajar: ajar ?? (alive ? 0 : 0.35) }));
      if (top === 'lintel') timber(b, [-w / 2 - 0.24, h + 0.08, 0.0], [w / 2 + 0.24, h + 0.1, 0.0], 0.2, 0.17, own.wood);
    }));
    return this;
  }
  /** The wall itself, holed, then everything that was said. */
  raise(bodies: Body[], more: Partial<Adobe> = {}): void {
    const { b, own } = this, { wear } = own.design, scars: NonNullable<Adobe['scars']> = [];
    // The coat goes where there is a reason: at the foot, where it splashes; at the corners; under the top, where the rain gets in.
    for (const [k, { w, h, d, at = [0, 0, 0], yaw = 0 }] of bodies.entries()) if (!yaw && wear > 0.08) for (let n = 0; n < Math.round(wear * 3.4 + (k ? 0 : 0.4)); n++) b.apart(() => {
      const low = n % 2 === 0, side = b.random() < 0.5 ? -1 : 1;
      scars.push({ at: [at[0] + side * w * b.between(0.3, 0.5), at[1] + (low ? b.between(0.2, 0.7) : h - b.between(0.15, 0.6)), at[2] + d / 2], size: b.between(0.45, 0.8) * (0.7 + wear), tall: b.between(0.5, 1) });
    });
    walls(b, { look: own.wall, foot: { h: 0.42, look: own.foot, out: 0.05 }, reveal: own.inside, soft: 0.07, chips: 3 + Math.round(wear * 8), cell: 0.08, bodies, holes: this.holes, scars, ...more }, []);
    for (const draw of this.later) draw();
  }
}

/** Growth that has had water: it starts from a wet foot, never from the middle of a wall. */
export function vine(b: Builder, own: Own, line: P3[], from = 0.35, flower = 0.4): void {
  own.extra(b, from, () => climber(b, line, { r: 0.26, hang: 0.6, flower: own.alive ? flower : 0, thick: own.alive ? 1 : 0.5 }));
}
