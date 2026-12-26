import { butte, type Feature, type Shape, tallOf } from './features';
import { hash, perlin, smoothstep, spline } from './noise';

/**
 * The great shapes of generation 4: things to drive into, over or along, and not only to look at. Local axes: the way
 * in comes from +U, which faces a road (see `shapeIn` in worldgen.ts). Lengths in m, `r` is the radius of the shape.
 */
export type Formation = 'meteor' | 'split' | 'ramp' | 'serpentine' | 'dryfall' | 'horseshoe' | 'basin' | 'forest' | 'ridge' | 'amphitheatre';

/** Radius, height (or depth), and what they are called. The largest of each are the rarest. */
export const FORMATIONS: Record<Formation, { radius: [number, number]; height: [number, number]; nouns: string[] }> = {
  meteor: { radius: [310, 460], height: [24, 40], nouns: ['Cratère d’impact', 'Astroblème'] },
  split: { radius: [300, 430], height: [78, 118], nouns: ['Mesa fendue', 'Faille'] },
  ramp: { radius: [360, 480], height: [44, 58], nouns: ['Table', 'Rampe'] },
  serpentine: { radius: [380, 480], height: [54, 72], nouns: ['Col', 'Lacets'] },
  dryfall: { radius: [300, 410], height: [46, 66], nouns: ['Cascade sèche', 'Chute morte'] },
  horseshoe: { radius: [380, 500], height: [34, 48], nouns: ['Méandre', 'Fer à cheval'] },
  basin: { radius: [340, 620], height: [8, 14], nouns: ['Bassin de sel', 'Cuvette blanche'] },
  forest: { radius: [300, 440], height: [20, 34], nouns: ['Forêt de pierre', 'Aiguilles'] },
  ridge: { radius: [390, 500], height: [46, 60], nouns: ['Arête', 'Lame'] },
  amphitheatre: { radius: [340, 440], height: [42, 58], nouns: ['Amphithéâtre', 'Gradins'] },
};
export const isFormation = (kind: string): kind is Formation => kind in FORMATIONS;

/** Foot to top of a cliff made of two hard layers. In 0..1, out 0..1. */
const WALL = spline([[0, 0], [0.22, 0.09], [0.32, 0.16], [0.5, 0.54], [0.66, 0.58], [0.86, 0.97], [1, 1]]);
const block = (u: number, v: number) => (Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6) ** (1 / 2.6);
const clamp = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const phase = (f: Feature) => (f.seed % 628) / 100;

// What the ground and the way in must agree on.
/** Middle of the corridor of a split mesa, and half its width. */
const slot = (f: Feature, u: number) => 24 * Math.sin(u / 74 + phase(f)) * smoothstep(0, 90, Math.abs(u));
const slotWidth = (u: number) => 10.5 + 27 * smoothstep(58, 18, Math.abs(u));
/** The corridor that leads to a dry waterfall. */
const gully = (u: number) => 15 * Math.sin(u / 52) * smoothstep(20, 110, u);
/** Middle of a crest. */
const crest = (f: Feature, u: number) => 0.09 * f.radius * Math.sin(u / (0.24 * f.radius) + phase(f)) * smoothstep(0, 0.25 * f.radius, Math.abs(u));
/** What one climbs is never steeper than a truck likes. */
const climbed = (f: Feature) => Math.min(f.height, 0.118 * f.radius);
const HAIRPINS = 4;
const face = (f: Feature) => ({ foot: 0.66 * f.radius, top: 0.12 * f.radius });
/** Half the opening of the loop of a horseshoe, from its middle. */
const NECK = 0.72;

/** What a formation does to a place: (u, v) in its axes, `d` m from its middle, `uneven` a slow noise around 0. */
export function formationShape(f: Feature, u: number, v: number, d: number, uneven: number, risen: { x: number; z: number } | null = null): Shape {
  const r = f.radius, t = d / r, edge = smoothstep(r, r * 0.95, d), H = tallOf(f, !!risen);
  /** `outside`: m from the foot of the side that shows from far; `inside`: of the walls one drives along. */
  const cliff = (outside: number, inside: number, thick: number, floor: number): Shape => {
    const cover = smoothstep(1, 0.9, t);
    if (!risen) {
      const rise = WALL(Math.min(outside, inside) / thick) * edge;
      return { cover, height: H * rise, rock: smoothstep(0.03, 0.12, rise), basalt: 0, floor: floor * edge };
    }
    // From generation 5 on, rubble at the foot of what shows from far: the walls one drives along stay walls.
    const out = butte(outside, H, risen.x, risen.z, f.seed), within = WALL(inside / thick), sheer = within < out.rise, rise = Math.min(out.rise, within) * edge;
    return { cover, height: H * rise, rock: sheer ? smoothstep(0.03, 0.12, rise) : out.rock, scree: sheer ? 0 : out.scree * edge, basalt: 0, floor: floor * edge };
  };
  switch (f.kind) {
    case 'meteor': {
      const at = t + uneven * 0.55, rim = 0.6, breach = 0.86 * smoothstep(0.34, 0.12, Math.abs(Math.atan2(v, u)));
      const inside = smoothstep(0.31, rim, at), low = -0.55 * H;
      let h = at < rim ? low + (H - low) * inside : H * clamp((0.97 - at) / (0.97 - rim)) ** 2;
      if (h > 0) h *= 1 - breach;
      const wall = inside * smoothstep(0.7, rim, at) * (1 - breach);
      return { cover: smoothstep(1, 0.82, t), height: h * edge, rock: 0.85 * smoothstep(0.25, 0.7, wall), basalt: 0, floor: 0.5 * smoothstep(0.36, 0.28, at) };
    }
    case 'split': {
      const e = block(u / (0.92 * r), v / (0.64 * r)) + uneven * 0.6, across = Math.abs(v - slot(f, u)) - slotWidth(u) - 3 * perlin(u / 19, v / 40, f.seed + 2);
      return cliff((1 - e) * 0.5 * r, across * 1.7, 44, smoothstep(5, -3, across) * smoothstep(0, 0.08, 1 - e));
    }
    case 'ramp': {
      const top = climbed(f), e = block(u / (0.9 * r), v / (0.6 * r)) + uneven * 0.55, body = WALL((1 - e) * 0.5 * r / 44);
      const up = clamp((0.94 * r - u) / (1.04 * r)), away = Math.abs(v) - 12, here = u < -0.08 * r ? body : up;
      const h = away < 0 ? here : body > here ? here + (body - here) * smoothstep(0, 9, away) : Math.max(body, here - 0.6 * away / top);
      const wall = away > 0 && body > 0.05 && body < 0.97 ? 1 : smoothstep(0.03, 0.12, body) * (away < 0 ? 0 : 1) * 0.55;
      return { cover: smoothstep(1, 0.9, t), height: top * h * edge, rock: wall * edge, basalt: 0, floor: smoothstep(3, -3, away) * smoothstep(0, 0.1, up) * edge };
    }
    case 'serpentine': {
      const { foot, top } = face(f), at = u + uneven * 90 * smoothstep(60, 190, Math.abs(v)), front = smoothstep(foot, top, at), back = smoothstep(-0.92 * r, -0.05 * r, at);
      const sides = smoothstep(0.96 * r, 0.62 * r, Math.abs(v)), shoulder = 1 + 0.5 * smoothstep(120, 230, Math.abs(v)) * (0.7 + 0.8 * perlin(u / 130, v / 130, f.seed + 2));
      const h = front * back * sides * shoulder;
      return { cover: smoothstep(1, 0.86, t), height: H * h * edge, rock: 0.9 * smoothstep(0.08, 0.3, front) * smoothstep(1, 0.86, front) * sides, basalt: 0, floor: 0 };
    }
    case 'dryfall': {
      const e = block(u / (0.92 * r), v / (0.82 * r)) + uneven * 0.6, pool = d - 54 - 26 * uneven;
      const across = u > 0 ? Math.abs(v - gully(u)) - (19 + 24 * u / r) : Infinity, inner = Math.min(pool, across);
      const shape = cliff((1 - e) * 0.5 * r, inner * 1.5, 40, smoothstep(5, -3, inner));
      // On the top, the bed of the river that used to fall here.
      if (u < -30) shape.height -= 8 * smoothstep(20, 7, Math.abs(v - 16 * Math.sin(u / 46))) * smoothstep(0.6, 0.95, shape.height / H);
      shape.salt = 0.9 * smoothstep(33, 26, d + 60 * uneven);
      return shape;
    }
    case 'horseshoe': {
      // The river came and went on the far side: one arrives on the outside of the bend.
      const w = -u, ring = 0.47 * r, angle = Math.abs(Math.atan2(v, w)), endW = ring * Math.cos(NECK), endV = ring * Math.sin(NECK);
      const bend = angle > NECK ? Math.abs(d - ring) : Math.hypot(w - endW, Math.abs(v) - endV), arm = w > endW ? Math.abs(Math.abs(v) - endV) : Infinity;
      const wall = Math.min(bend, arm) - 21 + 34 * uneven, cut = 1 - WALL(wall / 32), deep = cut * smoothstep(0.98 * r, 0.42 * r, w);
      return { cover: smoothstep(1, 0.86, t), height: -H * deep, rock: smoothstep(0.03, 0.12, deep) * smoothstep(-1, 3, wall), basalt: 0, floor: smoothstep(2, -4, wall) * deep };
    }
    case 'basin': {
      const at = t + uneven * 0.7, h = 0.45 * smoothstep(0.98, 0.88, at) + 0.55 * smoothstep(0.82, 0.74, at);
      return { cover: smoothstep(1, 0.86, at), height: -H * h * edge, rock: 0.5 * smoothstep(0.5, 0.75, h) * smoothstep(1, 0.8, h), basalt: 0, floor: 0, salt: smoothstep(0.76, 0.71, at) };
    }
    case 'forest': {
      const CELL = 47, i = Math.floor(u / CELL), j = Math.floor(v / CELL);
      let rise = 0;
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
        // (From generation 5 on they are needles three times as high: stouter, so that they stand.)
        const dice = hash(a, b, f.seed), wide = (7 + 7 * ((dice >>> 16) & 255) / 255) * (risen ? 1.55 : 1);
        const pu = (a + 0.22 + 0.56 * (dice & 255) / 255) * CELL, pv = (b + 0.22 + 0.56 * ((dice >>> 8) & 255) / 255) * CELL;
        // A lane through the middle, and a clearing.
        if (dice >>> 24 < 40 || Math.abs(pv) < wide + 9 || pu * pu + pv * pv < 58 * 58 || pu * pu + pv * pv > 0.8 * r * r) continue;
        const away = Math.hypot(u - pu, v - pv) / (wide * (1 + 0.24 * perlin(u / 9, v / 9, f.seed + 3)));
        if (away < 1) rise = Math.max(rise, smoothstep(1, 0.52, away) * (0.42 + 0.58 * ((dice >>> 20) & 15) / 15) * (0.94 + 0.06 * (1 - away)));
      }
      return { cover: 0.7 * smoothstep(1, 0.8, t), height: H * rise, rock: smoothstep(0.02, 0.16, rise), basalt: 0, floor: 0.6 * smoothstep(10, 5, Math.abs(v)) * edge };
    }
    case 'ridge': {
      const top = climbed(f), away = Math.max(0, Math.abs(v - crest(f, u)) - 5.5 - 20 * smoothstep(64, 26, Math.abs(u))), side = clamp(1 - away / (0.27 * r * (1 + uneven * 1.6))) ** 1.5;
      const along = clamp(1 - Math.abs(u) / (0.94 * r));
      return { cover: smoothstep(1, 0.8, t), height: top * along * side, rock: 0.85 * smoothstep(0.05, 0.25, along) * smoothstep(0, 9, away) * smoothstep(0.12, 0.4, side), basalt: 0, floor: 0 };
    }
    default: { // amphitheatre
      const stage = 0.335 * r, open = smoothstep(0.5, 0.86, Math.abs(Math.atan2(v, u)) + uneven), step = 6 * clamp((d - stage) / (0.5 * r)), level = Math.floor(step);
      const tier = Math.min(1, (level + smoothstep(0.5, 0.86, step - level)) / 6), outer = WALL(((0.95 + uneven * 0.6) * r - d) / 40), h = tier * open * (d > 0.8 * r ? outer : 1);
      return { cover: smoothstep(1, 0.9, t), height: H * h * edge, rock: 0.9 * smoothstep(0.02, 0.1, h), basalt: 0, floor: smoothstep(stage, stage * 0.86, d) };
    }
  }
}

type Spot = { x: number; z: number };
/** How one enters a formation: a way from its edge to a place worth the trip. `skirt`: m around the place that are levelled with it. */
export interface Visit { points: Spot[]; goal: Spot; radius: number; skirt: number; kind: 'viewpoint' | 'stunts' | 'bivouac' | 'hidden' }

export function visitOf(f: Feature): Visit | null {
  const r = f.radius, c = Math.cos(f.yaw), s = Math.sin(f.yaw), out = ([u, v]: [number, number]): Spot => ({ x: f.x + u * c + v * s, z: f.z - u * s + v * c });
  const line = (from: number, to: number, side: (u: number) => number) => {
    const count = Math.max(3, Math.round((from - to) / 24));
    return Array.from({ length: count + 1 }, (_, k): [number, number] => { const u = from + (to - from) * k / count; return [u, side(u)]; });
  };
  const visit = (kind: Visit['kind'], local: [number, number][], goal: [number, number], radius: number, skirt: number): Visit => ({ kind, points: local.map(out), goal: out(goal), radius, skirt });
  switch (f.kind) {
    case 'cirque': return visit('hidden', line(0.99 * r, 0.4 * r, (u) => -18 * Math.sin(u / 60)), [0, 0], 95, 26);
    case 'meteor': return visit('hidden', line(r, 95, () => 0), [0, 0], 95, 24);
    case 'split': return visit('bivouac', line(r, 24, (u) => slot(f, u)), [0, 0], 22, 6);
    case 'ramp': return visit('viewpoint', line(r, -0.32 * r + 24, () => 0), [-0.32 * r, 0], 24, 30);
    case 'dryfall': return visit('bivouac', line(r, 26, gully), [4, 0], 22, 8);
    case 'horseshoe': return visit('viewpoint', line(r, 0.47 * r + 88, () => 0), [0.47 * r + 66, 0], 21, 10);
    case 'basin': return visit('hidden', line(r, 95, () => 0), [0, 0], 95, 30);
    case 'forest': return visit('bivouac', line(r, 24, () => 0), [0, 0], 24, 12);
    case 'ridge': return visit('viewpoint', line(r, 22, (u) => crest(f, u)), [0, 0], 22, 10);
    case 'amphitheatre': return visit('stunts', line(r, 95, () => 0), [0, 0], 95, 16);
    case 'serpentine': {
      const { foot, top } = face(f), wide = 104, local: [number, number][] = [[r, 0], [foot + 60, 0]], leg = (foot - top) / HAIRPINS;
      for (let k = 0; k < HAIRPINS; k++) {
        const side = k % 2 ? -1 : 1, u = foot + 14 - k * leg;
        for (const share of k ? [-0.72, 0, 0.72] : [0.3, 0.72]) local.push([u - leg * 0.5 * (share + 1) * 0.72, side * share * wide]);
        local.push([u - leg * 0.86, side * wide]);
      }
      local.push([top - 6, (HAIRPINS % 2 ? 1 : -1) * wide * 0.45], [0.02 * r + 22, 0]);
      return visit('viewpoint', local, [0, 0], 22, 24);
    }
    default: return null;
  }
}
