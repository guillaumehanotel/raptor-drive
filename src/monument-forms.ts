import { smoothstep } from './noise';

type Draw = (k: number) => number;

export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/**
 * The last unbroken bed of a cliff. The back is sunk into its face, the nose points downhill (+z).
 * A fracture takes one corner away. In some places a second, broken bed still rests on the first.
 * The caller adds the same grain, warp and strata as to a rock arch.
 */
export function shelfOf(r: Draw) {
  const reach = 13 + 2.5 * r(601), breadth = 6.4 + 2.5 * r(602), side = r(603) < 0.5 ? -1 : 1;
  const thickness = 3.3 + 1.4 * r(604), dip = (r(605) - 0.45) * 0.17, breakAt = reach + 1.6 - 2.4 * r(606);
  const cap = r(607) < 0.62, height = 2.4 + 3.6 * r(608), offset = 1.5 + 6 * r(609);
  return (x: number, y: number, z: number): number => {
    const across = side * x + 0.11 * z, level = y - dip * z - 0.055 * across;
    const lip = smoothstep(0, reach, z);
    // Two faults in plan, a long undercut and a thicker lip. The buttress stays behind the overhang.
    const rim = smax(Math.abs(across) - breadth * (1 - 0.47 * lip), z - reach, 1.7);
    const fault = Math.max(0.7 * (z - breakAt + across), -8 - z);
    const bottom = thickness - 4.2 + 1.25 * smoothstep(13, 6, z);
    let d = smax(smax(rim, fault, 0.75), Math.max(level - thickness, bottom - level), 0.75);
    const heel = z + 2.7 + 1.8 * smoothstep(-1, -5, level);
    const shoulder = Math.hypot((across - 0.6) * 0.8, heel) - 4.6 - 1.8 * smoothstep(-3, 1.7, level);
    d = smin(d, smax(shoulder, Math.max(level - thickness + 1.3, -4.5 - level), 1.0), 1.6);
    if (cap) {
      const top = level - thickness + 0.19 * (z - offset);
      const slab = smax(Math.abs(across + 1) - 3.4, Math.abs(z - offset) - 4.4, 1.6);
      d = smin(d, smax(slab + 0.19 * top, Math.max(top - height, thickness - level - 0.9), 1.1), 0.4);
    }
    return d;
  };
}

/** A root that comes out of the ground and dives back into it: half an ellipse, upright or nearly. */
export interface Loop { x: number; z: number; turn: number; span: number; rise: number; thick: number; taper: number; lean: number; sway: number; swayAt: number; knots: number; thorns: Thorn[] }
/** Where a thorn stands on the ellipse, which way it points and how long it is. */
export interface Thorn { cos: number; sin: number; du: number; dv: number; dw: number; length: number }
/** A shoot that ends in a crook, as a young fern does, with the bud of a thistle inside. */
export interface Crook { x: number; z: number; turn: number; height: number; lean: number; thick: number; coil: number }

/** The road goes along +z. Two roots cross over it, a flower curls back over the higher one. */
export function rootArch(r: Draw, room: number, loops: Loop[], crooks: Crook[]): void {
  const side = r(610) < 0.5 ? -1 : 1, span = room + 4.9 + r(611), rise = 13.5 + 2.4 * r(612);
  for (let i = 0; i < loops.length; i++) {
    const sign = i ? -1 : 1;
    Object.assign(loops[i], {
      x: 0, z: sign * 2.4, turn: sign * side * 0.13, span: span + i * 0.5, rise: rise - i * 2.8,
      lean: -sign * 0.22, thick: i ? 1.65 : 2.35, taper: 0.8,
    });
  }
  crooks.push({
    x: side * span, z: 1, turn: (side > 0 ? Math.PI : 0) + (r(613) - 0.5) * 0.7,
    height: rise + 1.2, lean: 2.4 + r(614), thick: 1.45, coil: 3.2,
  });
}

/** A broken rib cage around a sinkhole. The low roots run towards the pit, the flower leans into it. */
export function tendril(r: Draw, loops: Loop[], crooks: Crook[]): void {
  const side = r(620) < 0.5 ? -1 : 1, turn = Math.PI / 2, rise = 9 + 3.4 * r(621);
  Object.assign(loops[0], { x: side, z: 1.2, turn, span: 9 + 1.4 * r(622), rise, lean: 0.12 * side });
  Object.assign(loops[1], { x: -side, z: 0, turn: turn + side * 0.52, span: 7 + r(623), rise: rise - 3, lean: -0.15 * side });
  crooks.push({
    x: -side * 1.8, z: -1.6, turn: turn + 0.18 * side, height: rise + 3.8, lean: 6 + 2.4 * r(624), thick: 1.65, coil: 3.1,
  });
}
