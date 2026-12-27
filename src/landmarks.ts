import { hash, lerp, random, smoothstep, valueNoise3 } from './noise';
import { type Crook, type Loop, type Thorn, rootArch, shelfOf, smax, smin, tendril } from './monument-forms';

/**
 * Rock arches and mushroom rocks, the roots of the Chiendent where they come out of the ground, and the trees of
 * another age, turned to stone where they stood. A height map has one height per point, so it cannot make overhangs:
 * these are 3D density functions, turned into a mesh.
 *
 * Everything is in units of the size of the landmark: a giant is the same shape, three or four times as large.
 */
export interface Landmark {
  x: number;
  y: number; // ground level
  z: number;
  yaw: number;
  size: number;
  kind: 'arch' | 'mushroom' | 'root' | 'tree' | 'shelf' | 'rootArch' | 'tendril';
  seed: number;
  /** Yaw of the road that passes under it: no sand is banked there. */
  clear?: number;
  /** m, half the width its opening leaves free on the ground: a road and its verges. */
  room?: number;
}

export interface LandmarkMesh {
  position: Float32Array; // relative to the landmark
  normal: Float32Array;
  index: Uint32Array;
  /** Roots and stone trees: they are not the rock of the place, and bring their own colours. */
  color?: Float32Array;
}

export const LANDMARK_RADIUS = 20; // m, for size 1
export const LANDMARK_SHADOW = 130; // m, how far it can fall, for the common sizes
/** The size of the largest: seen from a kilometre away. */
export const GIANT = 4.2;
const COMMON = 1.45; // the size of the largest of the others
/** m, how far the shadow of one can fall. */
export const shadowOf = (l: Landmark): number => LANDMARK_SHADOW * Math.max(1, l.size / COMMON);
/** The same for the largest there can be. */
export const LANDMARK_REACH = (LANDMARK_SHADOW * GIANT) / COMMON;

// Each landmark draws its own proportions from its seed: no two look alike.
interface Column {
  x: number; z: number; height: number; stem: number; flare: number; pinch: number;
  leanX: number; leanZ: number; cap: number; capThick: number; capX: number; capZ: number; tilt: number;
}
/** What is left of a limb: where it leaves the trunk (of its height), which way, how steeply, how long, how thick (of the trunk there). */
interface Limb { at: number; turn: number; rise: number; long: number; thick: number; bend: number; twig: number }
/** A trunk wider than a house, broken off, buttressed at its foot. */
interface Trunk { height: number; girth: number; taper: number; leanX: number; leanZ: number; sway: number; swayAt: number; roots: number; limbs: Limb[] }
interface Shape {
  warp: number; rough: number; strata: number; strataFreq: number; strataPhase: number;
  columns: Column[];
  shelf?: Distance;
  trunk?: Trunk;
  loops?: Loop[];
  crooks?: Crook[];
  ring?: { span: number; rise: number; thick: number; topThin: number; asym: number; depth: number };
  fin?: { length: number; height: number; width: number; holeX: number; holeY: number; holeW: number; holeH: number; slope: number };
}

function shapeOf(l: Landmark): Shape {
  const r = (k: number) => random(l.seed, k, 4049);
  const shape: Shape = {
    warp: 0.8 + 1.3 * r(1), rough: 0.6 + 0.7 * r(2), strata: 0.08 + 0.24 * r(3), strataFreq: 1.3 + 1.8 * r(4),
    strataPhase: r(5) * 9, columns: [],
  };
  if (l.kind === 'shelf') {
    shape.shelf = shelfOf(r);
    shape.warp = 0.6 + 0.5 * r(1);
    shape.rough = 0.65;
  } else if (l.kind === 'tree') {
    // A tree of another age, turned to stone where it stood: a short trunk, four to six great limbs that fork, and
    // the leader that went on up from where the trunk ends. All of them broken off.
    const count = 4 + Math.floor(r(500) * 2.99), first = r(502) * 6.28, limbs: Limb[] = [];
    shape.warp = 0.3 + 0.45 * r(1);
    // (Each a good third of a turn after the one below: none hides another.)
    for (let i = 0; i < count; i++) limbs.push({
      at: 0.55 + 0.4 * (i + r(510 + i)) / count, turn: first + i * 2.4 + (r(520 + i) - 0.5) * 0.9, rise: 0.2 + 0.6 * r(530 + i),
      long: 8 + 4 * r(540 + i), thick: 0.42 + 0.14 * r(550 + i), bend: 0.3 + 0.6 * r(560 + i), twig: r(570 + i),
    });
    limbs.push({ at: 0.98, turn: r(580) * 6.28, rise: 1.1 + 0.3 * r(581), long: 7 + 3 * r(582), thick: 0.7, bend: 0.1, twig: r(583) });
    shape.trunk = { height: 8 + 2.5 * r(501), girth: 1.9 + 0.7 * r(503), taper: 0.55 + 0.12 * r(504), leanX: (r(505) - 0.5) * 0.2, leanZ: (r(506) - 0.5) * 0.2,
      sway: 0.5 + r(507), swayAt: r(508) * 6.28, roots: 4 + Math.floor(r(509) * 2.99), limbs };
  } else if (l.kind === 'root' || l.kind === 'rootArch' || l.kind === 'tendril') {
    // Two to four roots whose planes cross: the first is the great one, the others lean on it.
    const count = l.kind === 'root' ? 2 + Math.floor(r(200) * 2.99) : 2, first = r(201) * Math.PI;
    shape.warp = 0.5 + 0.8 * r(1);
    shape.loops = [];
    for (let i = 0; i < count; i++) {
      const span = i ? 4.5 + 4.5 * r(220 + i) : 8 + 3.5 * r(220), rise = i ? 5.5 + 7 * r(250 + i) : 12.5 + 4.5 * r(250), thorns: Thorn[] = [];
      // Thorns on its back, a few, pointing out and a little to one side then the other: the Chiendent is a thistle.
      for (let k = 0, most = 3 + Math.floor(r(400 + i) * 4); k < most; k++) {
        const angle = Math.PI * (0.14 + 0.72 * (k + 0.2 + 0.6 * r(410 + i * 9 + k)) / most), cos = Math.cos(angle), sin = Math.sin(angle);
        const out = Math.hypot(cos * rise, sin * span), side = (k % 2 ? 0.55 : -0.55) * (0.5 + r(420 + i * 9 + k)), long = Math.hypot(1, side);
        thorns.push({ cos, sin, du: (cos * rise) / out / long, dv: (sin * span) / out / long, dw: side / long, length: 2.3 + 1.9 * r(430 + i * 9 + k) });
      }
      shape.loops.push({
        x: i ? (r(230 + i) - 0.5) * 7 : 0, z: i ? (r(240 + i) - 0.5) * 7 : 0, turn: first + (i / count) * Math.PI + (r(210 + i) - 0.5) * 0.6,
        span, rise, thick: i ? 1.3 + 0.6 * r(260 + i) : 1.9 + 0.6 * r(260), taper: 0.55 + 0.3 * r(270 + i), lean: (r(280 + i) - 0.5) * 0.36,
        sway: 0.6 + 1.1 * r(290 + i), swayAt: r(295 + i) * 6.28, knots: 0.1 + 0.14 * r(298 + i), thorns,
      });
    }
    shape.crooks = [];
    if (l.kind === 'rootArch' || l.kind === 'tendril') {
      shape.warp *= 0.72;
      if (l.kind === 'rootArch') rootArch(r, (l.room ?? 10) / l.size, shape.loops, shape.crooks);
      else tendril(r, shape.loops, shape.crooks);
      return shape;
    }
    // A giant always flowers: one shoot at least, above its roots, seen from as far as they are.
    const giant = l.size > 2, shoots = giant ? 1 + Math.floor(r(202) * 2) : Math.floor(r(202) * 2.6);
    for (let i = 0; i < shoots; i++) {
      const angle = r(300 + i) * Math.PI * 2, far = 4 + 6 * r(310 + i);
      shape.crooks.push({
        x: Math.cos(angle) * far, z: Math.sin(angle) * far, turn: angle + (r(320 + i) - 0.5) * 2.4, height: (giant && !i ? 12.5 : 7.5) + (giant && !i ? 4 : 6.5) * r(330 + i),
        lean: 1 + 2.5 * r(340 + i), thick: 1.15 + 0.4 * r(350 + i), coil: 2.6 + 0.9 * r(360 + i),
      });
    }
  } else if (l.kind === 'mushroom') {
    // A cluster of hoodoos: one main pillar, up to three lesser ones, some only eroded spires.
    const count = 1 + Math.floor(r(6) * 3.99);
    for (let i = 0; i < count; i++) {
      const angle = r(10 + i) * Math.PI * 2, far = i ? 4.5 + 5.5 * r(20 + i) : 0;
      const stem = 1.5 + 1.0 * r(30 + i);
      shape.columns.push({
        x: Math.cos(angle) * far, z: Math.sin(angle) * far,
        height: i ? 5 + 8 * r(40 + i) : 10 + 6 * r(40), stem, flare: 0.6 + 1.5 * r(50 + i), pinch: 0.08 + 0.24 * r(60 + i),
        leanX: (r(70 + i) - 0.5) * 0.18, leanZ: (r(80 + i) - 0.5) * 0.18,
        cap: !i || r(90 + i) < 0.7 ? stem * (1.4 + 0.9 * r(100 + i)) : 0, capThick: 1.8 + 1.4 * r(110 + i),
        capX: (r(120 + i) - 0.5) * 1.0, capZ: (r(130 + i) - 0.5) * 1.0, tilt: (r(140 + i) - 0.5) * 0.35,
      });
    }
  } else if (l.room !== undefined || r(7) < 0.5) {
    shape.ring = { span: 6.5 + 6 * r(150), rise: 7.5 + 7 * r(151), thick: 1.5 + 1.7 * r(152), topThin: 0.45 + 0.4 * r(153),
      asym: (r(154) - 0.5) * 0.7, depth: 0.55 + 0.6 * r(155) };
    // What passes under it must pass: the feet stand outside the room asked for.
    if (l.room !== undefined) {
      const { ring } = shape;
      ring.asym *= 0.5;
      ring.span = Math.min(13.5, Math.max(ring.span, l.room / l.size + ring.thick * (1 + Math.abs(ring.asym)) + 2.2));
      ring.rise = Math.max(ring.rise, 0.8 * ring.span);
    }
  } else {
    // A sandstone fin with a window worn through it.
    const height = 10 + 6 * r(160), holeH = 2.6 + 3 * r(161);
    shape.fin = { length: 10 + 5 * r(162), height, width: 1.5 + 1.6 * r(163), holeX: (r(164) - 0.5) * 6,
      holeY: Math.min(height - holeH - 2.2, holeH + 0.6 + 2.5 * r(165)), holeW: 3.2 + 3.5 * r(166), holeH, slope: (r(167) - 0.5) * 0.5 };
  }
  return shape;
}

/** Signed distance to one rock, in meters (negative inside), from a world position. */
export type Distance = (x: number, y: number, z: number) => number;
const distances = new WeakMap<Landmark, Distance>();

/** The proportions of a rock are worked out once, not at each place it is measured from. */
export function distanceTo(l: Landmark): Distance {
  const known = distances.get(l);
  if (known) return known;
  const { size, seed } = l, [c, s] = [Math.cos(l.yaw), Math.sin(l.yaw)];
  const { warp, rough, strata, strataFreq, strataPhase, columns, ring, fin, loops, crooks, trunk, shelf } = shapeOf(l);
  const top = Math.max(...columns.map((col) => col.height));
  /** Where the middle of the trunk is at a height, and how thick it is there, flutes and buttresses aside. */
  const axis = (y: number): [number, number, number] => {
    const t = Math.max(0, Math.min(1, (y + 3) / (trunk!.height + 3)));
    return [trunk!.leanX * y + trunk!.sway * Math.sin(t * 3.1 + trunk!.swayAt) * t, trunk!.leanZ * y + trunk!.sway * Math.cos(t * 2.3 + trunk!.swayAt) * t, trunk!.girth * (1 - (1 - trunk!.taper) * t)];
  };
  // Each limb is two straight lengths, the second steeper than the first, and a fork where they meet: a start, a
  // direction, a length, the radius at both ends. (Nothing thinner than half a unit: the mesh would tear it.)
  const boughs: number[][] = [];
  if (trunk) for (const limb of trunk.limbs) {
    const y = limb.at * trunk.height, [ax, az, girth] = axis(y), wide = girth * limb.thick;
    const piece = (x0: number, y0: number, z0: number, turn: number, rise: number, long: number, from: number, to: number): number[] => {
      const [ux, uy, uz] = [Math.cos(turn) * Math.cos(rise), Math.sin(rise), Math.sin(turn) * Math.cos(rise)];
      boughs.push([x0, y0, z0, ux, uy, uz, long, from, to]);
      return [x0 + ux * long, y0 + uy * long, z0 + uz * long];
    };
    const elbow = piece(ax, y - 0.6, az, limb.turn, limb.rise, limb.long * 0.45, wide * 1.15, Math.max(0.6, wide * 0.8));
    piece(elbow[0], elbow[1], elbow[2], limb.turn + (limb.twig - 0.5) * 0.9, Math.min(1.3, limb.rise + limb.bend), limb.long * 0.55, Math.max(0.6, wide * 0.8), 0.5);
    piece(elbow[0], elbow[1], elbow[2], limb.turn + (limb.twig < 0.5 ? -1 : 1) * (0.7 + 0.5 * limb.twig), 0.15 + 0.6 * limb.twig, limb.long * (0.25 + 0.2 * limb.twig), Math.max(0.55, wide * 0.6), 0.5);
  }
  const turned = [...loops ?? [], ...crooks ?? []].map(({ turn }) => [Math.cos(turn), Math.sin(turn)]);
  const noise = (x: number, y: number, z: number, k: number) => valueNoise3(x * 0.09, y * 0.09, z * 0.09, seed + k) - 0.5;
  const distance: Distance = (wx, wy, wz) => {
    const dx = (wx - l.x) / size, dy0 = (wy - l.y) / size, dz = (wz - l.z) / size;
    // Low-frequency warp: wind and water never carve straight lines.
    const x0 = dx * c - dz * s, z0 = dx * s + dz * c;
    const x = x0 + warp * 2 * noise(x0, dy0, z0, 3);
    const dy = dy0 + warp * 1.2 * noise(x0, dy0, z0, 5);
    const z = z0 + warp * 2 * noise(x0, dy0, z0, 7);
    let d = shelf ? shelf(x, dy, z) : Infinity;
    for (const col of columns) {
      const cx = col.x + col.leanX * dy, cz = col.z + col.leanZ * dy;
      const t = Math.max(0, Math.min(1, dy / col.height));
      const spire = col.cap ? 1 : 1 - 0.75 * smoothstep(0.55, 1, t);
      const radius = col.stem * (1 + col.flare * smoothstep(0.4, -0.05, t)) * (1 - col.pinch * Math.exp(-(((t - 0.68) / 0.17) ** 2))) * spire;
      let part = smax(Math.hypot(x - cx, z - cz) - radius, dy - col.height - (col.cap ? col.capThick * 0.4 : 0), 0.6);
      if (col.cap) {
        const px = x - cx - col.capX, pz = z - cz - col.capZ;
        const py = dy - col.height - col.capThick * 0.1 - col.tilt * px;
        const flat = py < 0 ? 0.55 : 1; // hard underside, rounded top
        const q = Math.hypot(px / col.cap, py / (col.capThick * flat), pz / (col.cap * 0.85));
        part = smin(part, (q - 1) * Math.min(col.cap * 0.85, col.capThick * flat), 0.9);
      }
      d = Math.min(d, part);
    }
    if (ring) {
      const { span, rise, thick, topThin, asym, depth } = ring;
      const round = Math.abs(Math.hypot(x / span, (dy + 1) / rise) - 1) * (span + rise) * 0.5;
      const up = Math.max(0, (dy + 1) / rise);
      const foot = smoothstep(7, -2, dy);
      const width = thick * (1 - (1 - topThin) * smoothstep(0.3, 1, up)) * (1 + asym * Math.sign(x)) + 1.8 * foot;
      d = Math.hypot(round, z * depth) - width;
    } else if (fin) {
      const crest = fin.height * (1 - 0.55 * (x / fin.length) ** 4) + fin.slope * x + 2.2 * noise(x * 3, 0, 0, 11);
      const width = fin.width * (1 + 0.6 * smoothstep(3, -1, dy) - 0.25 * smoothstep(0.4, 1, dy / fin.height));
      const slab = smax(smax(Math.abs(x) - fin.length, dy - crest, 1.4), Math.abs(z) - width, 0.8);
      const hole = (Math.hypot((x - fin.holeX) / fin.holeW, (dy - fin.holeY) / fin.holeH) - 1) * Math.min(fin.holeW, fin.holeH);
      d = smax(slab, -hole, 0.9);
    }
    if (trunk) {
      const [ax, az, girth] = axis(dy), px = x - ax, pz = z - az, around = Math.atan2(pz, px);
      // Buttresses at its foot, as wide again as the trunk; flutes all the way up, as bark has.
      const foot = smoothstep(4.5, -1, dy), radius = girth * (1 + 0.75 * foot * (1 + 0.5 * Math.sin(around * trunk.roots + trunk.swayAt))) * (1 + 0.07 * Math.sin(around * 11 + dy * 0.35));
      // Broken off, not sawn: its top is a splintered slope.
      const broken = trunk.height + 1.6 * Math.sin(around * 2 + trunk.swayAt) + 2.2 * (valueNoise3(px * 0.8, 0, pz * 0.8, seed + 51) - 0.5);
      d = smax(Math.hypot(px, pz) - radius, dy - broken, 0.5);
      for (const [x0, y0, z0, ux, uy, uz, long, from, to] of boughs) {
        const t = Math.max(0, Math.min(1, ((x - x0) * ux + (dy - y0) * uy + (z - z0) * uz) / long)), far = long * t;
        d = smin(d, Math.hypot(x - x0 - ux * far, dy - y0 - uy * far, z - z0 - uz * far) - (from + (to - from) * t), 0.8);
      }
      // Bark turned to stone: long lumps along the trunk, and the grain of the rock it has become.
      const gnarl = (valueNoise3(x * 0.4, dy * 0.12, z * 0.4, seed + 21) - 0.5) * 1.2 + (valueNoise3(x * 1.1, dy * 0.4, z * 1.1, seed + 23) - 0.5) * 0.5;
      return (d + gnarl * 0.5 * rough) * 0.8 * size;
    }
    if (loops) {
      d = 1e6; // (not infinity: a smooth minimum would make nothing of it)
      for (let n = 0; n < loops.length; n++) {
        const loop = loops[n];
        const [cos, sin] = turned[n], u = (x - loop.x) * cos + (z - loop.z) * sin, v = dy + 1.5, where = Math.atan2(v, u);
        // It does not stay in its plane: it sways from one side to the other on its way over.
        const across = (z - loop.z) * cos - (x - loop.x) * sin - loop.lean * dy - loop.sway * Math.sin(where * 2 + loop.swayAt) * smoothstep(0, 3, dy);
        const round = Math.abs(Math.hypot(u / loop.span, v / loop.rise) - 1) * (loop.span + loop.rise) * 0.5;
        // Thick where it comes out, thinner where it dives back, and at the top; knotted all along.
        const radius = loop.thick * (1 - 0.3 * smoothstep(0.2, 1, v / loop.rise)) * (loop.taper + (1 - loop.taper) * smoothstep(-0.7, 0.7, u / loop.span)) * (1 + loop.knots * Math.sin(where * 9 + loop.swayAt * 3))
          + 0.9 * smoothstep(3.5, -1.5, dy);
        d = smin(d, Math.hypot(round, across) - radius, 0.7);
        for (const thorn of loop.thorns) {
          const pu = u - loop.span * thorn.cos, pv = v - loop.rise * thorn.sin;
          if (Math.abs(pu) + Math.abs(pv) > thorn.length + 4) continue;
          const t = Math.max(0, Math.min(1, (pu * thorn.du + pv * thorn.dv + across * thorn.dw) / thorn.length)), far = thorn.length * t;
          d = smin(d, Math.hypot(pu - thorn.du * far, pv - thorn.dv * far, across - thorn.dw * far) - loop.thick * 0.68 * (1 - 0.8 * t), 0.35);
        }
      }
      for (let n = 0; n < crooks!.length; n++) {
        const crook = crooks![n];
        const [cos, sin] = turned[loops.length + n], t = Math.max(0, Math.min(1, (dy + 3) / (crook.height + 3)));
        // The shoot, from under the ground to where it starts to curl.
        const sx = crook.x + cos * crook.lean * t * t, sz = crook.z + sin * crook.lean * t * t;
        const stem = Math.hypot(x - sx, dy - (-3 + t * (crook.height + 3)), z - sz) - crook.thick * (1.25 - 0.4 * t) - 0.8 * smoothstep(3, -1.5, dy);
        // The crook: a ring in the upright plane of the shoot, thinner and thinner, around a bud.
        const cx = crook.x + cos * (crook.lean + crook.coil), cz = crook.z + sin * (crook.lean + crook.coil), cy = crook.height;
        const a = (x - cx) * cos + (z - cz) * sin, b = dy - cy, w = (z - cz) * cos - (x - cx) * sin;
        const around = Math.atan2(b, -a), along = (around < -0.6 ? around + Math.PI * 2 : around) / (Math.PI * 2);
        const coil = Math.hypot(Math.hypot(a, b) - crook.coil, w) - crook.thick * (0.92 - 0.3 * along);
        // The head of a thistle: bristling, not a ball.
        const bud = Math.hypot(a, b, w * 1.25) - (crook.coil - crook.thick * 0.5) - 1.5 * (valueNoise3(a * 1.1, b * 1.1, w * 1.1, seed + 41 + n) - 0.45);
        d = smin(d, smin(smin(stem, coil, 0.6), bud, 0.5), 0.7);
      }
      // Bark: long lumps, no layers.
      const gnarl = (valueNoise3(x * 0.3, dy * 0.16, z * 0.3, seed + 21) - 0.5) * 1.3 + (valueNoise3(x * 0.9, dy * 0.45, z * 0.9, seed + 23) - 0.5) * 0.6;
      d += gnarl * 0.6 * rough;
      if (l.kind === 'rootArch') {
        // Cut the clear span AFTER the warp, up to 12 m over a road climbing 10% either way.
        // Two more grid cells leave room for the corners cut by the mesh.
        const room = (l.room ?? 10) / size, high = 12 / size + 0.1 * Math.abs(z0);
        d = smax(d, Math.min(room - Math.abs(x0), high - dy0) + 1.6, 0.6);
      }
      return d * 0.8 * size;
    }
    // Ledges of harder sandstone, then grain.
    const ledge = Math.sin(dy * strataFreq + strataPhase + noise(x, dy, z, 13) * 3) * strata;
    const bumps = (valueNoise3(x * 0.22, dy * 0.22, z * 0.22, seed) * 2 - 1) * 0.9 + (valueNoise3(x * 0.7, dy * 0.7, z * 0.7, seed + 9) - 0.5) * 0.7;
    // Thin overhangs (caps) get less grain, or the mesh tears them into floating flakes.
    const grain = columns.length ? 0.6 - 0.35 * smoothstep(0.75, 1, dy / top) : 0.6;
    return (d + ledge + bumps * grain * rough) * 0.8 * size;
  };
  distances.set(l, distance);
  return distance;
}

/** Linear colours: the dark and the pale of the bark, the green of what is young, the dark and the pale of the bloom. */
const BARK = [[0.026, 0.017, 0.013], [0.14, 0.085, 0.045]], SAGE = [0.1, 0.15, 0.035], BLOOM = [[0.2, 0.008, 0.11], [0.62, 0.05, 0.36]];
/** The colour of a root at one of its points: bark, greener toward the sky, and the bloom of a thistle in each crook. */
function barkOf(l: Landmark): (x: number, y: number, z: number, out: Float32Array, at: number) => void {
  const { size, seed } = l, [c, s] = [Math.cos(l.yaw), Math.sin(l.yaw)], crooks = shapeOf(l).crooks ?? [];
  return (wx, wy, wz, out, at) => {
    const dx = (wx - l.x) / size, dy = (wy - l.y) / size, dz = (wz - l.z) / size, x = dx * c - dz * s, z = dx * s + dz * c;
    // Fibres run along the root, which mostly climbs: stripes that turn slowly around the upright.
    const fibre = valueNoise3(x * 1.3, dy * 0.22, z * 1.3, seed + 31), patch = valueNoise3(x * 0.18, dy * 0.18, z * 0.18, seed + 33);
    const young = 0.55 * smoothstep(5, 15, dy) * smoothstep(0.35, 0.75, patch);
    let bloom = 0;
    for (const crook of crooks) {
      const cos = Math.cos(crook.turn), sin = Math.sin(crook.turn), cx = crook.x + cos * (crook.lean + crook.coil), cz = crook.z + sin * (crook.lean + crook.coil);
      // (The warp of the shape moves the bud by a metre or two: the bloom is wider than it.)
      bloom = Math.max(bloom, smoothstep(crook.coil + 0.2, crook.coil - crook.thick * 0.9, Math.hypot(x - cx, dy - crook.height, z - cz)));
    }
    for (let k = 0; k < 3; k++) {
      const bark = BARK[0][k] + (BARK[1][k] - BARK[0][k]) * fibre, grown = bark + (SAGE[k] - bark) * young;
      out[at + k] = grown + (BLOOM[0][k] + (BLOOM[1][k] - BLOOM[0][k]) * fibre - grown) * bloom;
    }
  };
}

/** Linear colours of wood turned to stone: the dark and the rust of its bark, the pale of the mineral that took its place. */
const STONEWOOD = [[0.024, 0.017, 0.014], [0.15, 0.068, 0.036]], MINERAL = [0.38, 0.26, 0.16];
/** The colour of a stone tree at one of its points: streaks along the trunk, and bands of paler mineral across them. */
function stoneOf(l: Landmark): (x: number, y: number, z: number, out: Float32Array, at: number) => void {
  const { size, seed } = l, [c, s] = [Math.cos(l.yaw), Math.sin(l.yaw)];
  return (wx, wy, wz, out, at) => {
    const dx = (wx - l.x) / size, dy = (wy - l.y) / size, dz = (wz - l.z) / size, x = dx * c - dz * s, z = dx * s + dz * c;
    const fibre = valueNoise3(x * 1.2, dy * 0.14, z * 1.2, seed + 31), band = smoothstep(0.56, 0.78, valueNoise3(x * 0.16, dy * 0.55, z * 0.16, seed + 33)) * 0.7;
    for (let k = 0; k < 3; k++) {
      const bark = STONEWOOD[0][k] + (STONEWOOD[1][k] - STONEWOOD[0][k]) * fibre;
      out[at + k] = bark + (MINERAL[k] * (0.6 + 0.4 * fibre) - bark) * band;
    }
  };
}

/** Whether the way from one point to the next goes through the opening of an arch. Nothing solid lets anybody through elsewhere. */
export function goesUnder(l: Landmark, from: Point, to: Point): boolean {
  if (l.kind !== 'arch' && l.kind !== 'rootArch') return false;
  const c = Math.cos(l.yaw), s = Math.sin(l.yaw), depth = (p: Point) => (p.x - l.x) * s + (p.z - l.z) * c, a = depth(from), b = depth(to);
  if (a > 0 === b > 0) return false;
  const t = a / (a - b), at = (u: number, v: number) => (u + (v - u) * t) / l.size;
  const x = at(from.x - l.x, to.x - l.x) * c - at(from.z - l.z, to.z - l.z) * s, y = at(from.y - l.y, to.y - l.y);
  const { x: middle, half, top } = openingOf(l);
  return Math.abs(x - middle) < half && y < top;
}
interface Point { x: number; y: number; z: number }

/** Where the hole of an arch is and how high it goes, for size 1. */
const openings = new WeakMap<Landmark, { x: number; half: number; top: number }>();
function openingOf(l: Landmark): { x: number; half: number; top: number } {
  let opening = openings.get(l);
  if (!opening) {
    const { ring, fin, loops } = shapeOf(l);
    opening = loops ? { x: 0, half: loops[0].span, top: loops[1].rise - 1.5 }
      : ring ? { x: 0, half: ring.span, top: ring.rise } : { x: fin!.holeX, half: fin!.holeW, top: fin!.holeY + fin!.holeH };
    openings.set(l, opening);
  }
  return opening;
}

/** Height of the sand banked against the foot of a landmark, 0 away from it (world metres above l.y). */
export function landmarkSand(l: Landmark, wx: number, wz: number, windX: number, windZ: number): number {
  // Raising the valley floor to a shelf or a crater rim would fill in the gap under it.
  if (l.kind === 'shelf' || l.kind === 'tendril') return 0;
  const reach = 18 * l.size;
  const [dx, dz] = [wx - l.x, wz - l.z];
  if (Math.hypot(dx, dz) > (LANDMARK_RADIUS + 18) * l.size) return 0;
  const rock = distanceTo(l)(wx, l.y + 0.6 * l.size, wz);
  if (rock > reach * 1.9) return 0;
  // Longer tail on the lee side, as the wind drops its sand behind the rock.
  const lee = smoothstep(-2, 12, (dx * windX + dz * windZ) / l.size);
  const fall = smoothstep(reach * (1 + 0.9 * lee), 0, Math.max(0, rock));
  // Under an arch the road stays clear, as wide as it is. A root has thrown the ground up rather than gathered sand.
  const room = l.room ?? 10;
  const height = (2 + 1.8 * random(l.seed, 1, 4051)) * (l.kind === 'root' || l.kind === 'rootArch' ? 0.75 : 1) * Math.min(l.size, 2.6) * (l.clear === undefined ? 1 : 0.5 * smoothstep(room, room + 14, Math.abs(dx * Math.cos(l.clear) - dz * Math.sin(l.clear))));
  return height * fall ** 1.6 * (0.7 + 0.6 * valueNoise3(wx * 0.12, 0, wz * 0.12, l.seed + 17));
}

/** At most one landmark per large cell, placed on a spot accepted by `pick`. */
export function landmarkInCell(
  cx: number, cz: number, cell: number, seed: number,
  pick: (x: number, z: number, roll: number) => { y: number; kind: Landmark['kind'] } | null,
): Landmark | null {
  // A few tries per cell: the first suitable spot wins.
  for (let k = 0; k < 6; k++) {
    const x = (cx + 0.1 + 0.8 * random(cx, cz, seed + k * 3)) * cell;
    const z = (cz + 0.1 + 0.8 * random(cx, cz, seed + k * 3 + 1)) * cell;
    const roll = random(cx, cz, seed + k * 3 + 2);
    const found = pick(x, z, roll);
    if (found) {
      return { x, z, ...found, yaw: roll * 40, size: 0.85 + 0.6 * random(cx, cz, seed + 50), seed: hash(cx, cz, seed) % 10000 };
    }
  }
  return null;
}

/** The distances to a rock on a grid around it, border excepted: exact near its surface, elsewhere only known to be large. */
export interface Volume {
  field: Float32Array;
  exact: Uint8Array;
  nx: number;
  ny: number;
  nz: number;
  /** Cells from the first one to the middle of the rock, and to the ground. */
  half: number;
  low: number;
  step: number; // m
}

const LUMP = 4; // cells
/** The distance is taken never to change faster than this, per metre walked. At 2, one rock out of 900 had a corner 3 cm away. */
const STEEPEST = 2.3;

/** Half a megabyte: to be kept only as long as it serves. */
export function volumeOf(l: Landmark): Volume {
  const distance = distanceTo(l), step = 0.8 * l.size;
  const half = Math.ceil((LANDMARK_RADIUS * l.size) / step);
  const low = Math.ceil((6 * l.size) / step); // buried part
  const high = Math.ceil((23 * l.size) / step);
  const [nx, ny, nz] = [half * 2 + 1, low + high + 1, half * 2 + 1], field = new Float32Array(nx * ny * nz), exact = new Uint8Array(field.length);
  const at = (i: number, j: number, k: number) => distance(l.x + (i - half) * step, l.y + (j - low) * step, l.z + (k - half) * step);
  /** Lumps far enough from the surface have their middle speak for them. The others are looked at by halves, then cell by cell. */
  const fill = (i0: number, j0: number, k0: number, lump: number): void => {
    const off = (lump - 1) / 2, reach = STEEPEST * step * Math.sqrt(3) * (lump / 2), middle = lump > 1 ? at(i0 + off, j0 + off, k0 + off) : 0, far = Math.abs(middle) > reach;
    if (!far && lump > 2) {
      const half = lump / 2;
      for (let n = 0; n < 8; n++) fill(i0 + (n & 1) * half, j0 + ((n >> 1) & 1) * half, k0 + (n >> 2) * half, half);
      return;
    }
    const least = middle - Math.sign(middle) * reach * 0.75;
    for (let k = k0; k < Math.min(nz, k0 + lump); k++) for (let j = j0; j < Math.min(ny, j0 + lump); j++) for (let i = i0; i < Math.min(nx, i0 + lump); i++) {
      const border = i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1, n = (k * ny + j) * nx + i;
      field[n] = border ? 1 : far ? least : at(i, j, k);
      exact[n] = Number(border || !far);
    }
  };
  for (let k = 0; k < nz; k += LUMP) for (let j = 0; j < ny; j += LUMP) for (let i = 0; i < nx; i += LUMP) fill(i, j, k, LUMP);
  return { field, exact, nx, ny, nz, half, low, step };
}

/** The edges of a cell, as steps from its first corner to both ends. */
const EDGES = Array.from({ length: 12 }, (_, e) => {
  const axis = e >> 2, [a, b] = [e & 1, (e >> 1) & 1], from = axis === 0 ? [0, a, b] : axis === 1 ? [a, 0, b] : [a, b, 0], to = [...from];
  to[axis] = 1;
  return [from, to];
});

/** Naive surface nets: one vertex per cell crossed by the surface, joined across each crossing edge. */
export function meshLandmark(l: Landmark, { field, exact, nx, ny, nz, half, low, step }: Volume): LandmarkMesh {
  const distance = distanceTo(l), layer = nx * ny;
  const place = (i: number, j: number, k: number) => [(i - half) * step, (j - low) * step, (k - half) * step];
  /** What the surface goes past must be known for good. */
  const read = (i: number, j: number, k: number): number => {
    const n = (k * ny + j) * nx + i;
    if (!exact[n]) {
      const [x, y, z] = place(i, j, k);
      field[n] = distance(l.x + x, l.y + y, l.z + z);
      exact[n] = 1;
    }
    return field[n];
  };

  const vertexOf = new Int32Array(field.length).fill(-1);
  const position: number[] = [];
  const index: number[] = [];
  // Only for the new forms. The old ones keep their original shading, even on a previously shared link.
  const gradients: number[] | null = l.kind === 'shelf' || l.kind === 'rootArch' || l.kind === 'tendril' ? [] : null;
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const c = (k * ny + j) * nx + i, u = c + nx, w = c + layer, q = u + layer;
        const inside = Number(field[c] < 0) + Number(field[c + 1] < 0) + Number(field[u] < 0) + Number(field[u + 1] < 0)
          + Number(field[w] < 0) + Number(field[w + 1] < 0) + Number(field[q] < 0) + Number(field[q + 1] < 0);
        if (inside === 0 || inside === 8) continue; // all air, or all rock
        let [sx, sy, sz, n] = [0, 0, 0, 0];
        for (const [p, q] of EDGES) {
          if (field[c + p[0] + p[1] * nx + p[2] * layer] < 0 === field[c + q[0] + q[1] * nx + q[2] * layer] < 0) continue;
          const v0 = read(i + p[0], j + p[1], k + p[2]), v1 = read(i + q[0], j + q[1], k + q[2]), t = v0 / (v0 - v1);
          sx += p[0] + (q[0] - p[0]) * t;
          sy += p[1] + (q[1] - p[1]) * t;
          sz += p[2] + (q[2] - p[2]) * t;
          n++;
        }
        vertexOf[c] = position.length / 3;
        position.push(...place(i + sx / n, j + sy / n, k + sz / n));
        if (gradients) {
          // Interpolate the four parallel edges of each axis at the vertex. Almost all eight values
          // are already known, saving six full evaluations of the shape per vertex.
          const x = sx / n, y = sy / n, z = sz / n;
          const a = read(i, j, k), b = read(i + 1, j, k), e = read(i, j + 1, k), f = read(i + 1, j + 1, k);
          const g = read(i, j, k + 1), h = read(i + 1, j, k + 1), m = read(i, j + 1, k + 1), r = read(i + 1, j + 1, k + 1);
          gradients.push(
            lerp(lerp(b - a, f - e, y), lerp(h - g, r - m, y), z),
            lerp(lerp(e - a, f - b, x), lerp(m - g, r - h, x), z),
            lerp(lerp(g - a, h - b, x), lerp(m - e, r - f, x), y),
          );
        }
      }
    }
  }
  const quad = (inside: boolean, a: number, b: number, c: number, d: number) => {
    const [p, q, r, s] = [vertexOf[a], vertexOf[b], vertexOf[c], vertexOf[d]];
    if (inside) index.push(p, q, r, p, r, s);
    else index.push(p, r, q, p, s, r);
  };
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const c = (k * ny + j) * nx + i, inside = field[c] < 0;
        if (inside !== field[c + 1] < 0) quad(inside, c - nx - layer, c - layer, c, c - nx);
        if (inside !== field[c + nx] < 0) quad(inside, c - 1 - layer, c - 1, c, c - layer);
        if (inside !== field[c + layer] < 0) quad(inside, c - 1 - nx, c - nx, c, c - 1);
      }
    }
  }
  // Whatever the dice gave, nothing floats: only pieces rooted in the ground are kept.
  const parent = Int32Array.from({ length: position.length / 3 }, (_, i) => i);
  const find = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  for (let i = 0; i < index.length; i += 3) {
    parent[find(index[i])] = find(index[i + 1]);
    parent[find(index[i + 1])] = find(index[i + 2]);
  }
  const rooted = new Set<number>();
  for (let v = 0; v < parent.length; v++) if (position[v * 3 + 1] < 0) rooted.add(find(v));
  const kept = index.filter((_, i) => rooted.has(find(index[i - (i % 3)])));
  index.length = 0;
  for (const i of kept) index.push(i);

  const normal = new Float32Array(position.length);
  for (let v = 0; v < position.length; v += 3) {
    if (gradients) {
      const gx = gradients[v], gy = gradients[v + 1], gz = gradients[v + 2], len = Math.hypot(gx, gy, gz);
      if (len > 0.35 * step) {
        normal[v] = gx / len;
        normal[v + 1] = gy / len;
        normal[v + 2] = gz / len;
        continue;
      }
    }
    const [x, y, z] = [l.x + position[v], l.y + position[v + 1], l.z + position[v + 2]];
    const e = 0.3;
    const gx = distance(x + e, y, z) - distance(x - e, y, z);
    const gy = distance(x, y + e, z) - distance(x, y - e, z);
    const gz = distance(x, y, z + e) - distance(x, y, z - e);
    const len = Math.hypot(gx, gy, gz) || 1;
    normal.set([gx / len, gy / len, gz / len], v);
  }
  if (l.kind !== 'root' && l.kind !== 'tree' && l.kind !== 'rootArch' && l.kind !== 'tendril') return { position: new Float32Array(position), normal, index: new Uint32Array(index) };
  const color = new Float32Array(position.length), bark = l.kind === 'tree' ? stoneOf(l) : barkOf(l);
  for (let v = 0; v < position.length; v += 3) bark(l.x + position[v], l.y + position[v + 1], l.z + position[v + 2], color, v);
  return { position: new Float32Array(position), normal, index: new Uint32Array(index), color };
}
