import { hash, random, smoothstep, valueNoise3 } from './noise';

/**
 * Rock arches and mushroom rocks. A height map has one height per point, so it cannot
 * make overhangs: these are 3D density functions, turned into a mesh.
 */
export interface Landmark {
  x: number;
  y: number; // ground level
  z: number;
  yaw: number;
  size: number;
  kind: 'arch' | 'mushroom';
  seed: number;
}

export interface LandmarkMesh {
  position: Float32Array; // relative to the landmark
  normal: Float32Array;
  index: Uint32Array;
}

export const LANDMARK_RADIUS = 20; // m, for size 1

// Each landmark draws its own proportions from its seed: no two look alike.
interface Column {
  x: number; z: number; height: number; stem: number; flare: number; pinch: number;
  leanX: number; leanZ: number; cap: number; capThick: number; capX: number; capZ: number; tilt: number;
}
interface Shape {
  warp: number; rough: number; strata: number; strataFreq: number; strataPhase: number;
  columns: Column[];
  ring?: { span: number; rise: number; thick: number; topThin: number; asym: number; depth: number };
  fin?: { length: number; height: number; width: number; holeX: number; holeY: number; holeW: number; holeH: number; slope: number };
}
const shapes = new Map<string, Shape>();

function shapeOf(l: Landmark): Shape {
  const key = l.kind + l.seed;
  let shape = shapes.get(key);
  if (shape) return shape;
  const r = (k: number) => random(l.seed, k, 4049);
  shape = {
    warp: 0.8 + 1.3 * r(1), rough: 0.6 + 0.7 * r(2), strata: 0.08 + 0.24 * r(3), strataFreq: 1.3 + 1.8 * r(4),
    strataPhase: r(5) * 9, columns: [],
  };
  if (l.kind === 'mushroom') {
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
  } else if (r(7) < 0.5) {
    shape.ring = { span: 6.5 + 6 * r(150), rise: 7.5 + 7 * r(151), thick: 1.5 + 1.7 * r(152), topThin: 0.45 + 0.4 * r(153),
      asym: (r(154) - 0.5) * 0.7, depth: 0.55 + 0.6 * r(155) };
  } else {
    // A sandstone fin with a window worn through it.
    const height = 10 + 6 * r(160), holeH = 2.6 + 3 * r(161);
    shape.fin = { length: 10 + 5 * r(162), height, width: 1.5 + 1.6 * r(163), holeX: (r(164) - 0.5) * 6,
      holeY: Math.min(height - holeH - 2.2, holeH + 0.6 + 2.5 * r(165)), holeW: 3.2 + 3.5 * r(166), holeH, slope: (r(167) - 0.5) * 0.5 };
  }
  shapes.set(key, shape);
  return shape;
}

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** Signed distance to the rock, in meters (negative inside), at a world position. */
export function landmarkDistance(l: Landmark, wx: number, wy: number, wz: number): number {
  const shape = shapeOf(l);
  const [dx, dy0, dz] = [(wx - l.x) / l.size, (wy - l.y) / l.size, (wz - l.z) / l.size];
  const [c, s] = [Math.cos(l.yaw), Math.sin(l.yaw)];
  // Low-frequency warp: wind and water never carve straight lines.
  const n = (x: number, y: number, z: number, k: number) => valueNoise3(x * 0.09, y * 0.09, z * 0.09, l.seed + k) - 0.5;
  const x0 = dx * c - dz * s, z0 = dx * s + dz * c;
  const x = x0 + shape.warp * 2 * n(x0, dy0, z0, 3);
  const dy = dy0 + shape.warp * 1.2 * n(x0, dy0, z0, 5);
  const z = z0 + shape.warp * 2 * n(x0, dy0, z0, 7);
  let d = Infinity;
  for (const col of shape.columns) {
    const cx = col.x + col.leanX * dy, cz = col.z + col.leanZ * dy;
    const t = Math.max(0, Math.min(1, dy / col.height));
    const spire = col.cap ? 1 : 1 - 0.75 * smoothstep(0.55, 1, t);
    const radius = col.stem * (1 + col.flare * smoothstep(0.4, -0.05, t)) * (1 - col.pinch * Math.exp(-(((t - 0.68) / 0.17) ** 2))) * spire;
    let part = smax(Math.hypot(x - cx, z - cz) - radius, dy - col.height - (col.cap ? col.capThick * 0.4 : 0), 0.6);
    if (col.cap) {
      const [px, pz] = [x - cx - col.capX, z - cz - col.capZ];
      const py = dy - col.height - col.capThick * 0.1 - col.tilt * px;
      const flat = py < 0 ? 0.55 : 1; // hard underside, rounded top
      const q = Math.hypot(px / col.cap, py / (col.capThick * flat), pz / (col.cap * 0.85));
      part = smin(part, (q - 1) * Math.min(col.cap * 0.85, col.capThick * flat), 0.9);
    }
    d = Math.min(d, part);
  }
  if (shape.ring) {
    const { span, rise, thick, topThin, asym, depth } = shape.ring;
    const ring = Math.abs(Math.hypot(x / span, (dy + 1) / rise) - 1) * (span + rise) * 0.5;
    const up = Math.max(0, (dy + 1) / rise);
    const foot = smoothstep(7, -2, dy);
    const width = thick * (1 - (1 - topThin) * smoothstep(0.3, 1, up)) * (1 + asym * Math.sign(x)) + 1.8 * foot;
    d = Math.hypot(ring, z * depth) - width;
  } else if (shape.fin) {
    const f = shape.fin;
    const top = f.height * (1 - 0.55 * (x / f.length) ** 4) + f.slope * x + 2.2 * n(x * 3, 0, 0, 11);
    const width = f.width * (1 + 0.6 * smoothstep(3, -1, dy) - 0.25 * smoothstep(0.4, 1, dy / f.height));
    const slab = smax(smax(Math.abs(x) - f.length, dy - top, 1.4), Math.abs(z) - width, 0.8);
    const hole = (Math.hypot((x - f.holeX) / f.holeW, (dy - f.holeY) / f.holeH) - 1) * Math.min(f.holeW, f.holeH);
    d = smax(slab, -hole, 0.9);
  }
  // Ledges of harder sandstone, then grain.
  const ledge = Math.sin(dy * shape.strataFreq + shape.strataPhase + n(x, dy, z, 13) * 3) * shape.strata;
  const rough = (valueNoise3(x * 0.22, dy * 0.22, z * 0.22, l.seed) * 2 - 1) * 0.9 + (valueNoise3(x * 0.7, dy * 0.7, z * 0.7, l.seed + 9) - 0.5) * 0.7;
  // Thin overhangs (caps) get less grain, or the mesh tears them into floating flakes.
  const grain = shape.columns.length ? 0.6 - 0.35 * smoothstep(0.75, 1, dy / Math.max(...shape.columns.map(c => c.height))) : 0.6;
  return (d + ledge + rough * grain * shape.rough) * 0.8 * l.size;
}

/** Height of the sand banked against the foot of a landmark, 0 away from it (world metres above l.y). */
export function landmarkSand(l: Landmark, wx: number, wz: number, windX: number, windZ: number): number {
  const reach = 18 * l.size;
  const [dx, dz] = [wx - l.x, wz - l.z];
  if (Math.hypot(dx, dz) > (LANDMARK_RADIUS + 18) * l.size) return 0;
  const rock = landmarkDistance(l, wx, l.y + 0.6 * l.size, wz);
  if (rock > reach * 1.9) return 0;
  // Longer tail on the lee side, as the wind drops its sand behind the rock.
  const lee = smoothstep(-2, 12, (dx * windX + dz * windZ) / l.size);
  const fall = smoothstep(reach * (1 + 0.9 * lee), 0, Math.max(0, rock));
  const height = (2 + 1.8 * random(l.seed, 1, 4051)) * l.size;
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

/** Naive surface nets: one vertex per cell crossed by the surface, joined across each crossing edge. */
export function meshLandmark(l: Landmark): LandmarkMesh {
  const step = 0.8 * l.size;
  const half = Math.ceil((LANDMARK_RADIUS * l.size) / step);
  const low = Math.ceil((6 * l.size) / step); // buried part
  const high = Math.ceil((23 * l.size) / step);
  const [nx, ny, nz] = [half * 2 + 1, low + high + 1, half * 2 + 1];
  const field = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const place = (i: number, j: number, k: number) => [(i - half) * step, (j - low) * step, (k - half) * step];
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const [x, y, z] = place(i, j, k);
        const border = i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1;
        field[at(i, j, k)] = border ? 1 : landmarkDistance(l, l.x + x, l.y + y, l.z + z);
      }
    }
  }

  const vertexOf = new Int32Array(field.length).fill(-1);
  const position: number[] = [];
  const index: number[] = [];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        let [sx, sy, sz, n] = [0, 0, 0, 0];
        for (let e = 0; e < 12; e++) {
          const axis = e >> 2;
          const [a, b] = [e & 1, (e >> 1) & 1];
          const p = axis === 0 ? [0, a, b] : axis === 1 ? [a, 0, b] : [a, b, 0];
          const q = [...p];
          q[axis] = 1;
          const v0 = field[at(i + p[0], j + p[1], k + p[2])];
          const v1 = field[at(i + q[0], j + q[1], k + q[2])];
          if (v0 < 0 === v1 < 0) continue;
          const t = v0 / (v0 - v1);
          sx += p[0] + (q[0] - p[0]) * t;
          sy += p[1] + (q[1] - p[1]) * t;
          sz += p[2] + (q[2] - p[2]) * t;
          n++;
        }
        if (!n) continue;
        vertexOf[at(i, j, k)] = position.length / 3;
        position.push(...place(i + sx / n, j + sy / n, k + sz / n));
      }
    }
  }
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const inside = field[at(i, j, k)] < 0;
        const quad = (next: number, a: number, b: number, c: number, d: number) => {
          if (inside === field[next] < 0) return;
          const [p, q, r, s] = [vertexOf[a], vertexOf[b], vertexOf[c], vertexOf[d]];
          if (inside) index.push(p, q, r, p, r, s);
          else index.push(p, r, q, p, s, r);
        };
        quad(at(i + 1, j, k), at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k));
        quad(at(i, j + 1, k), at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1));
        quad(at(i, j, k + 1), at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k));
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
    const [x, y, z] = [l.x + position[v], l.y + position[v + 1], l.z + position[v + 2]];
    const e = 0.3;
    const gx = landmarkDistance(l, x + e, y, z) - landmarkDistance(l, x - e, y, z);
    const gy = landmarkDistance(l, x, y + e, z) - landmarkDistance(l, x, y - e, z);
    const gz = landmarkDistance(l, x, y, z + e) - landmarkDistance(l, x, y, z - e);
    const len = Math.hypot(gx, gy, gz) || 1;
    normal.set([gx / len, gy / len, gz / len], v);
  }
  return { position: new Float32Array(position), normal, index: new Uint32Array(index) };
}
